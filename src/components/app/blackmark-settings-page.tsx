import {AboutPanel} from "@/components/app/about-page";
import {BlackmarkPage} from "@/components/app/blackmark-page";
import {useTheme} from "@/hooks/use-theme";

export function BlackmarkSettingsPage() {
    const {uiWorld, setUiWorld, uiScheme, setUiScheme} = useTheme();

    return (
        <BlackmarkPage title="设置">
            <section className="px-8 pb-16">
                <h2 className="text-2xl font-bold tracking-tight uppercase">界面</h2>
                <div className="mt-6 grid gap-px md:grid-cols-2">
                    <WorldCard
                        active={uiWorld === "blackmark"}
                        copy="底部导航，直角黑白"
                        onSelect={() => setUiWorld("blackmark")}
                        title="夜航黑标"
                    />
                    <WorldCard
                        active={uiWorld === "console"}
                        copy="左侧导航，可换配色"
                        onSelect={() => setUiWorld("console")}
                        title="战地控制台"
                    />
                </div>

                {uiWorld === "blackmark" ? (
                    <>
                        <h2 className="mt-14 text-2xl font-bold tracking-tight uppercase">明暗</h2>
                        <div className="mt-6 grid gap-px md:grid-cols-2">
                            <WorldCard
                                active={uiScheme === "night"}
                                copy="纯黑底"
                                onSelect={() => setUiScheme("night")}
                                title="夜航"
                            />
                            <WorldCard
                                active={uiScheme === "day"}
                                copy="浅灰底"
                                onSelect={() => setUiScheme("day")}
                                title="日间"
                            />
                        </div>
                    </>
                ) : null}

                <h2 className="mt-14 text-2xl font-bold tracking-tight uppercase">关于</h2>
                <div className="mt-6 border border-[var(--bm-hair)] bg-[var(--bm-surface)] px-6 py-6">
                    <AboutPanel active/>
                </div>
            </section>
        </BlackmarkPage>
    );
}

function WorldCard({
    active,
    copy,
    onSelect,
    title,
}: {
    active: boolean;
    copy: string;
    onSelect: () => void;
    title: string;
}) {
    return (
        <button
            aria-pressed={active}
            className="bm-scheme-card"
            data-active={active}
            onClick={onSelect}
            type="button"
        >
            <div className="text-2xl font-bold tracking-tight uppercase">{title}</div>
            <p className="bm-copy mt-3 max-w-[36ch] text-sm font-light">{copy}</p>
        </button>
    );
}
