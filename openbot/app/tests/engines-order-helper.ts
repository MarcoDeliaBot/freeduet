import type { RenderResult } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

/**
 * D275: moving an engine with the keyboard, as a person does: focus the chip, Space picks it up, arrows move it, Space
 * drops it. Nothing is written until "Save the order" is pressed, so `moveAndSave` presses that too.
 */
export const chipOf = (
  view: RenderResult,
  memberId: string,
  engine: string,
) => {
  const editor = view.container.querySelector(
    `[data-order-editor="${memberId}"]`,
  );
  if (!editor) throw new Error(`no order row for ${memberId}`);
  const chip = Array.from(editor.querySelectorAll("button[data-engine]")).find(
    (button) =>
      (button.getAttribute("aria-label") ?? "").startsWith(`${engine}, `),
  ) as HTMLElement | undefined;
  if (!chip) throw new Error(`no chip ${engine} for ${memberId}`);
  return chip;
};

export async function moveChip(
  user: UserEvent,
  view: RenderResult,
  memberId: string,
  engine: string,
  by: -1 | 1,
  steps = 1,
) {
  chipOf(view, memberId, engine).focus();
  await user.keyboard(" ");
  for (let step = 0; step < steps; step += 1)
    await user.keyboard(by === -1 ? "{ArrowLeft}" : "{ArrowRight}");
  await user.keyboard(" ");
}

export async function moveAndSave(
  user: UserEvent,
  view: RenderResult,
  memberId: string,
  memberName: string,
  engine: string,
  by: -1 | 1,
) {
  await moveChip(user, view, memberId, engine, by);
  await user.click(
    view.getByRole("button", { name: `Save the new order for ${memberName}` }),
  );
}
