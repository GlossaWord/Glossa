import { useMedia } from "../../hooks/useMedia";
import { guideFor } from "../../i18n/guide";
import { usePrefs } from "../../prefs";

export function GuideTab({ moderator }: { moderator: boolean }) {
  const { lang } = usePrefs();
  const mouse = useMedia("(pointer: fine)");
  return (
    <div className="flex flex-col gap-6">
      {guideFor(lang, moderator, mouse).map((s) => (
        <section key={s.title}>
          <h2 className="text-lg font-bold text-label">{s.title}</h2>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-text marker:text-accent-on-card">
            {s.items.map((i) => <li key={i}>{i}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
