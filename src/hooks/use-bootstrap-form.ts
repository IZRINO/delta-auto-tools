import {startTransition, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {invokeLogged as invoke} from "@/lib/logging";
import {computeIsDirty, isStaleSave} from "@/hooks/use-bootstrap-form-logic";
import {getErrorMessage} from "@/lib/error-utils";
import {invokeWithStartupRetry} from "@/lib/tauri-startup-retry";
import {LatestSaveQueue} from "@/hooks/autosave-queue";
import {useProfile} from "@/hooks/use-profile";

/** 定义工具页与 Rust 后端交互的规范 */
export interface BootstrapFormSpec<TBootstrap extends { settings: Record<string, unknown> }, TSettings, TForm> {
    /** Tauri 命令名，获取 bootstrap */
    getBootstrapCommand: string;
    /** Tauri 命令名，保存设置 */
    saveSettingsCommand: string;
    /** 将 bootstrap.settings 转换为表单可编辑态 */
    settingsToForm: (settings: TBootstrap["settings"]) => TForm;
    /** 将表单态解析回设置态（含验证） */
    parseSettingsForm: (form: TForm) => TSettings;
}

/** useBootstrapForm 配置 */
export interface UseBootstrapFormOptions<TBootstrap extends { settings: Record<string, unknown> }, TSettings, TForm> {
    spec: BootstrapFormSpec<TBootstrap, TSettings, TForm>;
    /** 是否在 Tauri 桌面环境中运行 */
    isNativeShell: boolean;
    /** 是否跳过初始加载（overlay 模式） */
    skipInitialLoad?: boolean;
    /** 加载中状态消息 */
    loadStatusMessage?: string;
    /** 加载完成就绪消息 */
    readyStatusMessage?: string;
    /** 浏览器预览模式状态消息 */
    previewStatusMessage?: string;
    /** 保存成功消息，可以是静态字符串或根据 bootstrap 动态生成 */
    saveSuccessMessage?: string | ((next: TBootstrap) => string);
    /** 保存进行中消息（Morse 需要） */
    saveInProgressMessage?: string;
    /** 是否使用 startTransition 包裹状态更新（Morse 需要） */
    useStartTransition?: boolean;
    /** updateForm 前置钩子（Rapidfire 的 clearStaleConfigError） */
    beforeUpdateForm?: () => void;
}

/** syncBootstrap 选项 */
export interface SyncBootstrapOptions {
    /** Morse: "full" | "regions" | "none"；Timer/Rapidfire: 同 syncForm */
    syncMode?: string;
    /** 是否同步 form（Timer/Rapidfire 使用） */
    syncForm?: boolean;
}

export interface UseBootstrapFormReturn<TBootstrap extends { settings: Record<string, unknown> }, TSettings, TForm> {
    bootstrap: TBootstrap | null;
    setBootstrap: React.Dispatch<React.SetStateAction<TBootstrap | null>>;
    form: TForm | null;
    setForm: React.Dispatch<React.SetStateAction<TForm | null>>;
    isDirty: boolean;
    updateForm: <K extends keyof TForm>(key: K, value: TForm[K]) => void;
    saveSettings: (settingsValue: TSettings, pendingVersion?: number) => Promise<void>;
    syncBootstrap: (opts?: SyncBootstrapOptions) => Promise<TBootstrap>;
    loading: boolean;
    saving: boolean;
    pageError: string | null;
    setPageError: React.Dispatch<React.SetStateAction<string | null>>;
    statusMessage: string;
    setStatusMessage: React.Dispatch<React.SetStateAction<string>>;
    /** autosave 版本号引用，传给 useAutosave 使用 */
    autosaveVersionRef: React.MutableRefObject<number>;
}

/**
 * 工具页共享的 Bootstrap/Form 双状态生命周期 hook。
 *
 * 管理：bootstrap + form 双状态、syncBootstrap、updateForm、isDirty（往返比较）、
 * saveSettings（含 stale guard）、初始加载 useEffect、loading/saving/pageError/statusMessage。
 *
 * 与 useAutosave 正交组合：useAutosave 提供 autosaveVersionRef，
 * useBootstrapForm 的 saveSettings 使用该 ref 做 stale guard。
 */
export function useBootstrapForm<TBootstrap extends { settings: Record<string, unknown> }, TSettings, TForm>(
    options: UseBootstrapFormOptions<TBootstrap, TSettings, TForm>,
): UseBootstrapFormReturn<TBootstrap, TSettings, TForm> {
    const {
        spec,
        isNativeShell,
        skipInitialLoad = false,
        loadStatusMessage = "正在加载...",
        readyStatusMessage = "就绪。",
        previewStatusMessage = "浏览器预览模式：当前仅验证布局，原生命令请在桌面端运行。",
        saveSuccessMessage = "设置已保存。",
        saveInProgressMessage,
        useStartTransition: shouldUseStartTransition = false,
        beforeUpdateForm,
    } = options;
    const {bootstrap: profileBootstrap, refreshSettingsRevision, settingsSessionRef} = useProfile();
    const profileReady = profileBootstrap !== null;
    const ownerGenerationRef = useRef(settingsSessionRef.current.generation);
    const lifecycleRef = useRef({mounted: false, generation: 0});
    const profileRef = useRef(profileBootstrap);
    profileRef.current = profileBootstrap;
    useEffect(() => {
        lifecycleRef.current.mounted = true;
        return () => {
            lifecycleRef.current.mounted = false;
            lifecycleRef.current.generation += 1;
        };
    }, []);

    // 稳定 spec 引用，避免页面级内联对象字面量导致无限循环（Issues #47/#48）
    const specRef = useRef(spec);
    specRef.current = spec;

    const autosaveVersionRef = useRef(0);
    const saveQueueRef = useRef<LatestSaveQueue<{
        settingsValue: TSettings;
        pendingVersion?: number;
        settingsRevision: number;
        profileId: string;
        lifecycle: number;
        formSnapshot: TForm | null;
    }> | null>(null);
    saveQueueRef.current ??= new LatestSaveQueue();
    const [bootstrap, setBootstrap] = useState<TBootstrap | null>(null);
    const [form, setForm] = useState<TForm | null>(null);
    const formRef = useRef(form);
    formRef.current = form;
    const [loading, setLoading] = useState(isNativeShell && !skipInitialLoad);
    const [saving, setSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState(
        isNativeShell && !skipInitialLoad ? loadStatusMessage : previewStatusMessage,
    );
    const [pageError, setPageError] = useState<string | null>(null);

    // 统一状态更新：可选 startTransition
    const updateState = useCallback(
        (updater: () => void) => {
            if (shouldUseStartTransition) {
                startTransition(updater);
            } else {
                updater();
            }
        },
        [shouldUseStartTransition],
    );

    // isDirty：往返比较（与 Timer/Rapidfire 现有方式一致，更健壮）
    const isDirty = useMemo(
        () =>
            computeIsDirty(
                form,
                bootstrap?.settings ?? null,
                specRef.current.settingsToForm as unknown as (s: Record<string, unknown>) => TForm,
                specRef.current.parseSettingsForm as unknown as (f: TForm) => Record<string, unknown>,
            ),
        [bootstrap, form],
    );

    // updateForm
    const updateForm = useCallback(
        <K extends keyof TForm>(key: K, value: TForm[K]) => {
            beforeUpdateForm?.();
            setForm((current) => (current ? {...current, [key]: value} : current));
        },
        [beforeUpdateForm],
    );

    const performSave = useCallback(
        async ({settingsValue, pendingVersion, settingsRevision, profileId, lifecycle, formSnapshot}: {
            settingsValue: TSettings;
            pendingVersion?: number;
            settingsRevision: number;
            profileId: string;
            lifecycle: number;
            formSnapshot: TForm | null;
        }) => {
            const isMountedSession = () => lifecycleRef.current.mounted
                && lifecycleRef.current.generation === lifecycle
                && ownerGenerationRef.current === settingsSessionRef.current.generation;
            const isCurrent = () => isMountedSession() && !settingsSessionRef.current.switching
                && profileRef.current?.activeProfileId === profileId;
            const assertCurrent = () => {
                if (!isCurrent()) throw new Error("配置已切换或页面已关闭，保存已取消。");
            };
            const doInvoke = (revision: number) => {
                assertCurrent();
                return invoke<TBootstrap>(specRef.current.saveSettingsCommand, {
                    settingsValue,
                    settingsRevision: revision,
                });
            };

            try {
                assertCurrent();
                setSaving(true);
                if (saveInProgressMessage) {
                    setStatusMessage(saveInProgressMessage);
                }

                // 首次尝试；若 revision 已被特勤处后台写入推进，捕获后刷新一次再重试。
                let next: TBootstrap;
                try {
                    next = await doInvoke(settingsRevision);
                } catch (firstError) {
                    const firstMsg = getErrorMessage(firstError);
                    if (firstMsg.includes("配置保存已陈旧")) {
                        assertCurrent();
                        if (isStaleSave(pendingVersion, autosaveVersionRef) || formRef.current !== formSnapshot) return;
                        const freshRevision = await refreshSettingsRevision(profileId);
                        if (isStaleSave(pendingVersion, autosaveVersionRef) || formRef.current !== formSnapshot) return;
                        next = await doInvoke(freshRevision);
                    } else {
                        throw firstError;
                    }
                }

                assertCurrent();
                const stale = isStaleSave(pendingVersion, autosaveVersionRef);

                const msg = typeof saveSuccessMessage === "function"
                    ? saveSuccessMessage(next)
                    : saveSuccessMessage;

                updateState(() => {
                    // 已落盘的旧响应仍更新基线，让撤销到原值的表单触发补偿保存。
                    setBootstrap(next);
                    if (!stale) {
                        setForm((current) => current === formSnapshot
                            ? specRef.current.settingsToForm(next.settings)
                            : current);
                        setPageError(null);
                        setStatusMessage(msg);
                    }
                });
            } catch (error) {
                if (!isCurrent()) throw error;
                if (isStaleSave(pendingVersion, autosaveVersionRef)) {
                    return;
                }
                const message = getErrorMessage(error);
                setPageError(message);
                setStatusMessage(message);
                throw error;
            } finally {
                if (isMountedSession()) setSaving(false);
            }
        },
        [autosaveVersionRef, refreshSettingsRevision, settingsSessionRef, saveInProgressMessage, saveSuccessMessage, updateState],
    );

    // 手动保存与 autosave 共用 latest-wins queue，同一工具最多一个 in-flight 请求。
    const saveSettings = useCallback(
        (settingsValue: TSettings, pendingVersion?: number) => {
            if (!profileBootstrap) return Promise.reject(new Error("当前配置尚未就绪，请稍后重试。"));
            return saveQueueRef.current!.enqueue(
                {
                    settingsValue,
                    pendingVersion,
                    settingsRevision: profileBootstrap.settingsRevision,
                    profileId: profileBootstrap.activeProfileId,
                    lifecycle: lifecycleRef.current.generation,
                    formSnapshot: formRef.current,
                },
                performSave,
            );
        },
        [performSave, profileBootstrap],
    );

    // syncBootstrap
    const syncBootstrap = useCallback(
        async (opts: SyncBootstrapOptions = {}): Promise<TBootstrap> => {
            const lifecycle = lifecycleRef.current.generation;
            const {syncMode, syncForm} = opts;
            const shouldSyncForm = syncMode === "full" || syncForm === true || formRef.current === null;

            const next = await invokeWithStartupRetry<TBootstrap>(specRef.current.getBootstrapCommand);
            if (!lifecycleRef.current.mounted || lifecycle !== lifecycleRef.current.generation
                || ownerGenerationRef.current !== settingsSessionRef.current.generation) return next;

            updateState(() => {
                setBootstrap(next);
                setPageError(null);

                if (shouldSyncForm) {
                    setForm(specRef.current.settingsToForm(next.settings));
                } else if (syncMode === "regions") {
                    setForm((current) =>
                        current
                            ? {...current, regions: next.settings.regions}
                            : specRef.current.settingsToForm(next.settings),
                    );
                }
                // syncMode "none" 或 syncForm false：仅更新 bootstrap，不动 form
            });

            return next;
        },
        [formRef, settingsSessionRef, updateState],
    );

    // 初始加载 useEffect
    useEffect(() => {
        if (skipInitialLoad) {
            return;
        }

        if (!isNativeShell) {
            setLoading(false);
            setPageError(null);
            setStatusMessage(previewStatusMessage);
            return;
        }
        if (!profileReady) return;

        let disposed = false;

        const load = async () => {
            try {
                setLoading(true);
                await syncBootstrap({syncForm: true});
                if (!disposed) {
                    setStatusMessage(readyStatusMessage);
                }
            } catch (error) {
                if (!disposed) {
                    const message = getErrorMessage(error);
                    setPageError(message);
                    setStatusMessage(message);
                }
            } finally {
                if (!disposed) {
                    setLoading(false);
                }
            }
        };

        void load();

        return () => {
            disposed = true;
        };
    }, [isNativeShell, skipInitialLoad, syncBootstrap, previewStatusMessage, readyStatusMessage, profileReady]);

    // 若工具事件先于初始 load 完成写入 bootstrap/form，兜底恢复加载状态与初始就绪文案。
    useEffect(() => {
        if (skipInitialLoad || !isNativeShell || !bootstrap || !form) {
            return;
        }

        if (loading) {
            setLoading(false);
        }
        setStatusMessage((current) =>
            current === loadStatusMessage ? readyStatusMessage : current,
        );
    }, [
        bootstrap,
        form,
        isNativeShell,
        skipInitialLoad,
        loading,
        loadStatusMessage,
        readyStatusMessage,
    ]);

    return {
        bootstrap,
        setBootstrap,
        form,
        setForm,
        isDirty,
        updateForm,
        saveSettings,
        syncBootstrap,
        loading: loading || (isNativeShell && !profileBootstrap),
        saving,
        pageError,
        setPageError,
        statusMessage,
        setStatusMessage,
        autosaveVersionRef,
    };
}
