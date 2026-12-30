/**
 * Markdown as the app draws it (D468). Half of a surrogate pair in raw HTML or in a comment makes the
 * renderer's HTML parser throw, so the text is made well formed first; and a message that still
 * cannot be drawn is shown as plain text, alone, in place of taking the page with it.
 */
import { Component, type ComponentProps, type ReactNode } from "react";
import { Streamdown } from "streamdown";

export class MarkdownBoundary extends Component<
  { text: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(before: { text: string }) {
    // A reply arrives in pieces: the next piece is tried again.
    if (this.state.failed && before.text !== this.props.text)
      this.setState({ failed: false });
  }

  render() {
    if (this.state.failed)
      return (
        <p className="whitespace-pre-wrap break-words">{this.props.text}</p>
      );
    return this.props.children;
  }
}

/** `Streamdown`, which every message of the app is drawn with through here. */
export function Markdown({
  children = "",
  ...props
}: ComponentProps<typeof Streamdown>) {
  const text = children.toWellFormed();
  return (
    <MarkdownBoundary text={text}>
      <Streamdown {...props}>{text}</Streamdown>
    </MarkdownBoundary>
  );
}
