import {act, StrictMode, useEffect, type ReactNode} from "react";
import {createRoot, type Root} from "react-dom/client";
import {parseHTML} from "linkedom";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {BlackmarkShell} from "@/components/app/blackmark-shell";
import type {ProfileBootstrap} from "@/components/app/profile-types";
import {useAutosave} from "@/hooks/use-autosave";
import {useBootstrapForm} from "@/hooks/use-bootstrap-form";
import {ProfileProvider, useProfile} from "@/hooks/use-profile";
import {PROFILE_EVENTS} from "@/lib/tauri-events";

const {invoke, listeners} = vi.hoisted(() => ({
    invoke: vi.fn(),
    listeners: new Map<string, Set<(event: {payload: unknown}) => void>>(),
}));

vi.mock("@/lib/logging", () => ({invokeLogged: invoke}));
vi.mock("@/lib/tauri-startup-retry", () => ({invokeWithStartupRetry: invoke}));
vi.mock("@/hooks/use-native-shell", () => ({useNativeShell: () => true}));
vi.mock("@/lib/tauri-listener", () => ({
    subscribeTauriEvent: (name: string, handler: (event: {payload: unknown}) => void) => {
        const handlers = listeners.get(name) ?? new Set();
        handlers.add(handler);
        listeners.set(name, handlers);
        return () => handlers.delete(handler);
    },
}));
vi.mock("@/components/app/profile-switcher", () => ({ProfileSwitcher: () => null}));
vi.mock("@/components/app/blackmark-scheme-toggle", () => ({BlackmarkSchemeToggle: () => null}));
vi.mock("@/components/app/blackmark-glyphs", () => ({BlackmarkGlyph: () => null}));
vi.mock("@/hooks/use-theme", () => ({useTheme: () => ({uiScheme: "night"})}));
vi.mock("@/hooks/use-global-enabled", () => ({
    useGlobalEnabled: () => ({globalEnabled: true, setGlobalEnabled: vi.fn()}),
}));
vi.mock("@/components/ui/tooltip", () => ({
    Tooltip: ({children}: {children: ReactNode}) => children,
    TooltipTrigger: ({children}: {children: ReactNode}) => children,
    TooltipContent: () => null,
}));

type Settings = {value: string};
type Bootstrap = {settings: Settings};
type SaveArgs = {settingsValue: Settings; settingsRevision: number};
type PendingSave = {
    args: SaveArgs;
    resolve: (bootstrap: Bootstrap) => void;
    reject: (error: Error) => void;
};

const spec = {
    getBootstrapCommand: "audit_get",
    saveSettingsCommand: "audit_save",
    settingsToForm: (settings: Settings) => ({...settings}),
    parseSettingsForm: (form: Settings) => ({...form}),
};

let root: Root;
let profile: ReturnType<typeof useProfile>;
let editor: ReturnType<typeof useBootstrapForm<Bootstrap, Settings, Settings>>;
let backend: ProfileBootstrap;
let stored: Map<string, Settings>;
let pending: PendingSave[];
let writes: Array<SaveArgs & {profileId: string}>;

function emit(name: string, payload: unknown) {
    listeners.get(name)?.forEach((handler) => handler({payload}));
}

function Editor({autosave}: {autosave: boolean}) {
    const state = useBootstrapForm<Bootstrap, Settings, Settings>({spec, isNativeShell: true});
    editor = state;
    useAutosave({
        form: state.form,
        isDirty: state.isDirty,
        disabled: !autosave || state.loading || !state.form,
        onSave: (snapshot, version) => state.saveSettings({...snapshot}, version),
        autosaveVersionRef: state.autosaveVersionRef,
    });
    const setBootstrap = editor.setBootstrap;
    // 对照计时器页：状态事件更新保存基线，不覆盖正在编辑的表单。
    useEffect(() => {
        const handler = (event: {payload: unknown}) => setBootstrap(event.payload as Bootstrap);
        listeners.set("audit://state-changed", new Set([handler]));
        return () => { listeners.get("audit://state-changed")?.delete(handler); };
    }, [setBootstrap]);
    return <p>{editor.form?.value}</p>;
}

function Host({blackmark = false, autosave = true, visible = true}: {blackmark?: boolean; autosave?: boolean; visible?: boolean}) {
    profile = useProfile();
    const content = visible ? <Editor autosave={autosave}/> : null;
    return blackmark
        ? <BlackmarkShell activePane="timer" onPaneChange={() => undefined}>{content}</BlackmarkShell>
        : content;
}

async function mount(options: {blackmark?: boolean; autosave?: boolean; strict?: boolean; visible?: boolean} = {}) {
    const content = <ProfileProvider><Host {...options}/></ProfileProvider>;
    await act(async () => {
        root.render(options.strict ? <StrictMode>{content}</StrictMode> : content);
    });
}

async function debounce() {
    await act(async () => { await vi.advanceTimersByTimeAsync(400); });
}

function finishSave() {
    const task = pending.shift();
    if (!task) throw new Error("没有待完成的保存请求");
    if (task.args.settingsRevision !== backend.settingsRevision) {
        task.reject(new Error("配置保存已陈旧"));
        return;
    }
    stored.set(backend.activeProfileId, task.args.settingsValue);
    task.resolve({settings: {...task.args.settingsValue}});
}

beforeEach(() => {
    vi.useFakeTimers();
    const {window} = parseHTML('<html><body><div id="root"></div></body></html>');
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    root = createRoot(document.getElementById("root")!);
    backend = {profiles: [], activeProfileId: "A", settingsRevision: 1};
    stored = new Map([["A", {value: "原值"}], ["B", {value: "另一配置"}]]);
    pending = [];
    writes = [];
    listeners.clear();
    invoke.mockReset();
    invoke.mockImplementation(async (command: string, args?: SaveArgs | {id: string}) => {
        if (command === "profile_get_bootstrap") return {...backend};
        if (command === "audit_get") return {settings: {...stored.get(backend.activeProfileId)!}};
        if (command === "profile_apply") {
            backend = {...backend, activeProfileId: (args as {id: string}).id, settingsRevision: backend.settingsRevision + 1};
            emit("audit://state-changed", {settings: {...stored.get(backend.activeProfileId)!}});
            emit(PROFILE_EVENTS.changed, {...backend});
            return;
        }
        if (command === "profile_rename") {
            emit(PROFILE_EVENTS.changed, {...backend});
            return {...backend};
        }
        if (command === "audit_save") {
            const saveArgs = args as SaveArgs;
            writes.push({...saveArgs, profileId: backend.activeProfileId});
            return new Promise<Bootstrap>((resolve, reject) => pending.push({args: saveArgs, resolve, reject}));
        }
        throw new Error(`未处理命令：${command}`);
    });
});

afterEach(async () => {
    await act(async () => {
        root.unmount();
        pending.splice(0).forEach((task) => task.reject(new Error("测试已结束")));
    });
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("真实配置页面生命周期", () => {
    it("初始配置身份就绪后才加载表单，延迟初始化不使后续保存失效", async () => {
        const implementation = invoke.getMockImplementation()!;
        let resolveProfile!: (bootstrap: ProfileBootstrap) => void;
        invoke.mockImplementation((command: string, args: unknown) => command === "profile_get_bootstrap"
            ? new Promise<ProfileBootstrap>((resolve) => { resolveProfile = resolve; })
            : implementation(command, args));
        await mount();
        expect(editor.loading).toBe(true);
        expect(invoke.mock.calls.some(([command]) => command === "audit_get")).toBe(false);
        await act(async () => { resolveProfile({...backend}); });
        expect(editor.loading).toBe(false);
        expect(editor.form?.value).toBe("原值");
        await act(async () => { editor.setForm({value: "修改值"}); });
        await debounce();
        await act(async () => { finishSave(); });
        expect(stored.get("A")?.value).toBe("修改值");
    });

    it("黑标切换配置后重载工具页，禁止旧表单自动写回新配置", async () => {
        await mount({blackmark: true});
        await act(async () => { await profile.switchProfile("B"); });
        await debounce();

        expect(editor.form?.value).toBe("另一配置");
        expect(writes).toEqual([]);
        expect(stored.get("B")?.value).toBe("另一配置");
        expect(profile.reloadNonce).toBe(1);
        expect(invoke.mock.calls.filter(([command]) => command === "audit_get")).toHaveLength(2);
    });

    it("同一配置后台推进 revision 后仍可刷新并重试保存", async () => {
        await mount({autosave: false});
        let result!: Promise<unknown>;
        await act(async () => {
            result = editor.saveSettings({value: "修改值"}).catch((error: unknown) => error);
        });
        backend = {...backend, settingsRevision: 2};
        await act(async () => { finishSave(); });
        expect(writes.map((write) => write.settingsRevision)).toEqual([1, 2]);
        await act(async () => { finishSave(); await result; });
        expect(stored.get("A")?.value).toBe("修改值");
    });

    it("切换配置与陈旧响应处于同一批处理时，不刷新版本误写新配置", async () => {
        await mount({autosave: false});
        await act(async () => {
            void editor.saveSettings({value: "旧配置修改"}).catch(() => undefined);
        });
        await act(async () => {
            await profile.switchProfile("B");
            finishSave();
        });
        expect(writes).toHaveLength(1);
        expect(stored.get("B")?.value).toBe("另一配置");
    });

    it("配置切换失败时，已取消保存不会留下永久保存中状态", async () => {
        await mount({autosave: false});
        const implementation = invoke.getMockImplementation()!;
        let rejectSwitch!: (error: Error) => void;
        invoke.mockImplementation((command: string, args: unknown) => command === "profile_apply"
            ? new Promise<void>((_, reject) => { rejectSwitch = reject; })
            : implementation(command, args));
        await act(async () => {
            void editor.saveSettings({value: "修改值"}).catch(() => undefined);
            void profile.switchProfile("B").catch(() => undefined);
        });
        await act(async () => { pending.shift()!.reject(new Error("配置保存已陈旧")); });
        await act(async () => { rejectSwitch(new Error("配置切换失败")); });
        expect(editor.saving).toBe(false);
        expect(profile.bootstrap?.activeProfileId).toBe("A");
        expect(writes).toHaveLength(1);
    });

    it("刷新读到另一配置时直接拒绝，无需等待 Context 重新 render", async () => {
        await mount({autosave: false});
        await act(async () => {
            void editor.saveSettings({value: "旧配置修改"}).catch(() => undefined);
        });
        // 模拟配置事件尚未送达；refresh 的返回值先于 React commit 到达。
        backend = {...backend, activeProfileId: "B", settingsRevision: 2};
        await act(async () => { finishSave(); });
        expect(writes).toHaveLength(1);
        expect(stored.get("B")?.value).toBe("另一配置");
    });

    it("页面卸载后取消陈旧重试及排队保存", async () => {
        await mount({autosave: false});
        await act(async () => {
            void editor.saveSettings({value: "首次修改"}).catch(() => undefined);
            void editor.saveSettings({value: "排队修改"}).catch(() => undefined);
        });
        await act(async () => { root.unmount(); });
        backend = {...backend, activeProfileId: "B", settingsRevision: 2};
        await act(async () => { finishSave(); });
        expect(writes).toHaveLength(1);
        expect(stored.get("B")?.value).toBe("另一配置");
    });

    it("等待刷新期间切换配置，旧刷新响应不能复活旧保存", async () => {
        await mount({autosave: false});
        const implementation = invoke.getMockImplementation()!;
        let resolveRefresh!: (bootstrap: ProfileBootstrap) => void;
        let deferRefresh = true;
        invoke.mockImplementation((command: string, args: unknown) => {
            if (command === "profile_get_bootstrap" && deferRefresh) {
                deferRefresh = false;
                return new Promise<ProfileBootstrap>((resolve) => { resolveRefresh = resolve; });
            }
            return implementation(command, args);
        });
        await act(async () => {
            void editor.saveSettings({value: "旧配置修改"}).catch(() => undefined);
        });
        backend = {...backend, settingsRevision: 2};
        await act(async () => { finishSave(); });
        const oldBootstrap = {...backend};
        await act(async () => { await profile.switchProfile("B"); });
        await act(async () => { resolveRefresh(oldBootstrap); });
        expect(writes).toHaveLength(1);
        expect(profile.bootstrap?.activeProfileId).toBe("B");
    });

    it.each(["卸载", "后续编辑"] as const)("等待刷新期间%s，旧请求不能继续重试", async (action) => {
        await mount({autosave: false});
        const implementation = invoke.getMockImplementation()!;
        let resolveRefresh!: (bootstrap: ProfileBootstrap) => void;
        invoke.mockImplementation((command: string, args: unknown) => command === "profile_get_bootstrap"
            ? new Promise<ProfileBootstrap>((resolve) => { resolveRefresh = resolve; })
            : implementation(command, args));
        await act(async () => {
            void editor.saveSettings({value: "首次修改"}).catch(() => undefined);
        });
        backend = {...backend, settingsRevision: 2};
        await act(async () => { finishSave(); });
        await act(async () => {
            if (action === "卸载") root.unmount();
            else editor.setForm({value: "后续修改"});
        });
        await act(async () => { resolveRefresh({...backend}); });
        expect(writes).toHaveLength(1);
        if (action === "后续编辑") expect(editor.form?.value).toBe("后续修改");
    });

    it("同一批处理切到另一配置再切回来，旧任务仍然失效", async () => {
        await mount({autosave: false});
        await act(async () => {
            void editor.saveSettings({value: "旧会话修改"}).catch(() => undefined);
        });
        await act(async () => {
            await profile.switchProfile("B");
            await profile.switchProfile("A");
            finishSave();
        });
        expect(writes).toHaveLength(1);
        expect(stored.get("A")?.value).toBe("原值");
    });

    it("同 ID 重新应用使旧任务失效，并重载工具页", async () => {
        await mount({blackmark: true});
        await act(async () => {
            void editor.saveSettings({value: "旧会话修改"}).catch(() => undefined);
        });
        stored.set("A", {value: "重新应用值"});
        await act(async () => {
            await profile.switchProfile("A");
            finishSave();
        });
        await debounce();
        expect(editor.form?.value).toBe("重新应用值");
        expect(writes).toHaveLength(1);
        expect(profile.reloadNonce).toBe(1);
    });

    it("同 ID 重新应用即使 revision 未变，也不会复活上次挂载的陈旧保存", async () => {
        await mount({blackmark: true, autosave: false});
        await act(async () => {
            void editor.saveSettings({value: "旧会话修改"}).catch(() => undefined);
        });
        const implementation = invoke.getMockImplementation()!;
        invoke.mockImplementation((command: string, args: unknown) => command === "profile_apply"
            ? Promise.resolve()
            : implementation(command, args));
        await act(async () => { await profile.switchProfile("A"); });
        await act(async () => { pending.shift()!.reject(new Error("配置保存已陈旧")); });
        expect(writes).toHaveLength(1);
        expect(profile.reloadNonce).toBe(1);
        expect(editor.form?.value).toBe("原值");
        expect(invoke.mock.calls.filter(([command]) => command === "audit_get")).toHaveLength(2);
    });

    it("后台推进 revision 后重命名配置，保留未保存表单", async () => {
        await mount({blackmark: true});
        await act(async () => { editor.setForm({value: "尚未保存的编辑"}); });
        backend = {...backend, settingsRevision: 2};
        await act(async () => { await profile.renameProfile("A", "新名称"); });
        expect(profile.reloadNonce).toBe(0);
        expect(editor.form?.value).toBe("尚未保存的编辑");
        await debounce();
        expect(writes).toHaveLength(1);
        expect(writes[0]?.settingsRevision).toBe(2);
        await act(async () => { finishSave(); });
        expect(stored.get("A")?.value).toBe("尚未保存的编辑");
    });

    it("后续编辑使陈旧保存失效，旧快照不再刷新并重试", async () => {
        await mount();
        await act(async () => { editor.setForm({value: "首次修改"}); });
        await debounce();
        await act(async () => { editor.setForm({value: "后续修改"}); });
        backend = {...backend, settingsRevision: 2};
        await act(async () => { finishSave(); });
        expect(writes).toHaveLength(1);
        expect(invoke.mock.calls.filter(([command]) => command === "profile_get_bootstrap")).toHaveLength(1);
        await debounce();
        expect(writes[1]?.settingsValue.value).toBe("后续修改");
        await act(async () => { finishSave(); });
        expect(writes[2]?.settingsValue.value).toBe("后续修改");
        await act(async () => { finishSave(); });
        expect(stored.get("A")?.value).toBe("后续修改");
    });

    it("忽略切换后迟到的陈旧配置事件", async () => {
        await mount({blackmark: true});
        const oldBootstrap = {...backend};
        await act(async () => { await profile.switchProfile("B"); });
        await act(async () => { emit(PROFILE_EVENTS.changed, oldBootstrap); });
        expect(profile.bootstrap?.activeProfileId).toBe("B");
        expect(editor.form?.value).toBe("另一配置");
    });

    it("当前保存失败保留表单并显示错误", async () => {
        await mount();
        await act(async () => { editor.setForm({value: "修改值"}); });
        await debounce();
        await act(async () => { pending.shift()!.reject(new Error("写盘失败")); });
        expect(editor.pageError).toBe("写盘失败");
        expect(editor.form?.value).toBe("修改值");
        expect(stored.get("A")?.value).toBe("原值");
    });

    it("StrictMode 重放 Effect 后正常保存", async () => {
        await mount({strict: true});
        await act(async () => { editor.updateForm("value", "修改值"); });
        await debounce();
        await act(async () => { finishSave(); });
        expect(editor.form?.value).toBe("修改值");
        expect(stored.get("A")?.value).toBe("修改值");
        expect(writes).toHaveLength(1);
    });

    it("StrictMode 重放前的延迟加载不能覆盖当前编辑", async () => {
        await mount({strict: true, visible: false});
        const implementation = invoke.getMockImplementation()!;
        const loads: Array<(bootstrap: Bootstrap) => void> = [];
        invoke.mockImplementation((command: string, args: unknown) => command === "audit_get"
            ? new Promise<Bootstrap>((resolve) => { loads.push(resolve); })
            : implementation(command, args));
        await act(async () => {
            root.render(<StrictMode><ProfileProvider><Host autosave={false}/></ProfileProvider></StrictMode>);
        });
        expect(loads).toHaveLength(2);
        await act(async () => { loads[1]!({settings: {value: "当前加载"}}); });
        await act(async () => { editor.setForm({value: "当前编辑"}); });
        await act(async () => { loads[0]!({settings: {value: "旧加载"}}); });
        expect(editor.form?.value).toBe("当前编辑");
        expect(editor.bootstrap?.settings.value).toBe("当前加载");
    });

    it.each(["updateForm", "setForm", "手动保存", "同批撤销"] as const)(
        "%s：保存途中撤销到原值，界面与存储最终都保留撤销结果",
        async (mode) => {
            await mount();
            await act(async () => {
                if (mode === "updateForm") editor.updateForm("value", "修改值");
                else editor.setForm({value: "修改值"});
            });
            if (mode === "手动保存") {
                await act(async () => {
                    void editor.saveSettings({value: "修改值"}).catch(() => undefined);
                });
            } else {
                await debounce();
            }
            await act(async () => {
                if (mode === "updateForm") editor.updateForm("value", "原值");
                else editor.setForm({value: "原值"});
                if (mode === "同批撤销") finishSave();
            });
            if (mode !== "同批撤销") await act(async () => { finishSave(); });

            expect(editor.form?.value).toBe("原值");
            await debounce();
            expect(writes[writes.length - 1]?.settingsValue.value).toBe("原值");
            await act(async () => { finishSave(); });
            expect(stored.get("A")?.value).toBe("原值");
            expect(editor.isDirty).toBe(false);
        },
    );
});
