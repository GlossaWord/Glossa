import { usePrefs } from "../../prefs";
import { Icon } from "../Icon";
import { Segmented } from "../Segmented";
import { Switch } from "../Switch";

const HeartDisc = ({ gold }: { gold?: boolean }) => (
  <span className={`mr-1 grid size-7 place-items-center rounded-full bg-bg ${gold ? "text-heart-gold" : "text-heart"}`}>
    <Icon name="heart" size={16} />
  </span>
);

const Group = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-2">
    <h2 className="text-sm font-semibold text-text-muted">{label}</h2>
    {children}
  </section>
);

export function InterfaceTab() {
  const { t, theme, setTheme, fontSize, setFontSize, heartColor, setHeartColor, minimalism, setMinimalism } = usePrefs();
  return (
    <div className="flex flex-col gap-6">
      <Group label={t("theme")}>
        <Segmented value={theme} onChange={setTheme} options={[{ value: "dark-royal", label: "Dark Royal" }, { value: "light-aqua", label: "Light Aqua" }]} />
      </Group>
      <Group label={t("fontSize")}>
        <Segmented value={fontSize} onChange={setFontSize} options={[{ value: "small", label: t("small"), className: "text-[0.875rem]" }, { value: "medium", label: t("medium") }, { value: "large", label: t("large"), className: "text-[1.1875rem]" }]} />
      </Group>
      <Group label={t("hearts")}>
        <Segmented value={heartColor} onChange={setHeartColor} options={[{ value: "red", label: t("red"), icon: <HeartDisc /> }, { value: "gold", label: t("gold"), icon: <HeartDisc gold /> }]} />
      </Group>
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-md border-[1.5px] border-border bg-card px-4 py-2">
        <div>
          <b className="font-semibold text-label">{t("minimalism")}</b>
          <small className="block text-sm text-text-muted">{t("minimalismHint")}</small>
        </div>
        <Switch checked={minimalism} onChange={setMinimalism} label={t("minimalism")} />
      </div>
    </div>
  );
}
