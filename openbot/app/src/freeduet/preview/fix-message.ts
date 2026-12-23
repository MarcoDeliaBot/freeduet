import type { Attachment } from "@copilotkit/react-core/v2";
import {
  PAGE_MARK_FILE_NAME,
  type PageMark,
  pageMarkNote,
} from "@openbot/shared/page-mark";
import { uploadToChannel } from "@/components/channels/composer/attachments";
import { newId } from "@/lib/new-id";

/**
 * The picture of the marked element, when somebody can take one. Slice S4 (the renderer in the
 * member's computer) supplies it; today nothing does, and the message goes without a picture. A
 * picture that fails never holds the message back.
 */
export type TakePicture = (input: {
  botId: string;
  path: string;
  mark: PageMark;
}) => Promise<File | null>;

/**
 * What goes with the person's words: the element data as an attached text file, and the picture when
 * there is one. NOTHING OF THE PAGE GOES IN THE TYPED TEXT. A message with attachments is a list of
 * parts, which the server never reads as "typed by the person" (`plugins/typed-recipients.ts`), so an
 * address inside a marked element cannot stand in for a card.
 */
export async function fixAttachments(input: {
  channelId: string;
  botId: string;
  path: string;
  mark: PageMark;
  takePicture?: TakePicture;
}): Promise<Attachment[]> {
  const upload = uploadToChannel(input.channelId, newId());
  const attach = async (
    file: File,
    type: "document" | "image",
  ): Promise<Attachment> => {
    const stored = await upload(file);
    return {
      id: newId(),
      type,
      source: stored,
      filename: file.name,
      size: file.size,
      status: "ready",
      metadata: stored.metadata,
    };
  };
  const attachments = [
    await attach(
      new File([pageMarkNote(input.path, input.mark)], PAGE_MARK_FILE_NAME, {
        type: "text/plain",
      }),
      "document",
    ),
  ];
  if (input.takePicture) {
    try {
      const picture = await input.takePicture({
        botId: input.botId,
        path: input.path,
        mark: input.mark,
      });
      if (picture) attachments.push(await attach(picture, "image"));
    } catch {
      // The message goes with the element data only.
    }
  }
  return attachments;
}
