/** Character count against a rough guide; a guide only, never a limit. */
export default function CharCount({ text, guide }: { text: string; guide: number }) {
  const count = text.trim().length;
  return (
    <p className="mt-1 text-xs text-taupe">
      {count} / ~{guide} characters
      {count > guide && " (Google may cut off the rest)"}
    </p>
  );
}
