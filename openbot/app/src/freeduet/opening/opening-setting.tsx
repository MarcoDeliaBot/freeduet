import { Segmented } from "@/components/duet/kit";
import { PageSection } from "@/components/layout/page-shell";
import { useT } from "@/freeduet/i18n/provider";
import { setOpening, useOpening } from "./choice";

/** Settings, Preferences: how Chat opens, and whether what should be read can be allowed from there (D506). */
export function OpeningSetting() {
  const t = useT();
  const { look, answer } = useOpening();
  return (
    <PageSection title={t("opening.setting.title")}>
      <p className="type-sub mt-1 text-duet-ink-2">
        {t("opening.setting.description")}
      </p>
      <div className="mt-3">
        <Segmented
          label={t("opening.setting.title")}
          onChange={(value) => setOpening({ look: value })}
          options={[
            { value: "lake", label: t("opening.setting.lake") },
            { value: "plain", label: t("opening.setting.plain") },
            { value: "off", label: t("opening.setting.off") },
          ]}
          value={look}
        />
      </div>
      {look === "off" ? null : (
        <>
          <h3 className="type-row mt-6 font-semibold">
            {t("opening.answer.title")}
          </h3>
          <p className="type-sub mt-1 text-duet-ink-2">
            {answer === "review"
              ? t("opening.answer.reviewHint")
              : t("opening.answer.directHint")}
          </p>
          <div className="mt-3">
            <Segmented
              label={t("opening.answer.title")}
              onChange={(value) => setOpening({ answer: value })}
              options={[
                { value: "review", label: t("opening.answer.review") },
                { value: "direct", label: t("opening.answer.direct") },
              ]}
              value={answer}
            />
          </div>
        </>
      )}
    </PageSection>
  );
}
