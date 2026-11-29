import { useT } from "@/freeduet/i18n/provider";
import { MemberPicture } from "@/freeduet/wide/mascot";
import { appConfig } from "@/lib/generated/application-config";

/**
 * FreeDuet's mascot, Iris's drawing, in the place the blue orb stood in the onboarding presentation
 * (D257). Same drawing and same size logic as the sign-in page (D214, `routes/sign.tsx`): `size` is the
 * bubble's footprint in CSS px, the orb's old footprint, so the layout of each step does not move.
 *
 * The screen-reader name is `sign.mascot.alt`, the key the sign-in page already uses, so no word is new.
 *
 * `finished` only marks the setup step's finish with `data-state="finished"`, the hook the orb's finish
 * had. The drawing itself has no motion, so the finish glow the orb played is not shown.
 */
export function OnboardingMascot({
  size,
  finished = false,
}: {
  size: number;
  finished?: boolean;
}) {
  const t = useT();
  return (
    <span
      aria-label={t("sign.mascot.alt", {
        product: appConfig.brand.productName,
      })}
      className="inline-flex"
      data-state={finished ? "finished" : undefined}
      role="img"
    >
      <MemberPicture agentId="freeduet" size={size} />
    </span>
  );
}
