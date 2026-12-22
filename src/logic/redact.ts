/**
 * Takes out the personal details it can recognize before a child's words leave the device.
 * It will miss some, which is why the parent's choice says so and AI conversations start switched off.
 */
export function withoutDetails(text: string, nickname: string): string {
  const name = nickname.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let out = text
    .replace(/\S+@\S+\.\S+/g, "[email]")
    .replace(/\b(https?:\/\/|www\.)\S+/gi, "[link]")
    .replace(/\b\d+\s+(\p{L}+\s+){1,3}(street|st|road|rd|avenue|ave|lane|ln|drive|dr|court|ct|way|place|boulevard|blvd)\b\.?/giu, "[address]")
    .replace(/\+?\d(?:[\s().-]*\d){5,}/g, "[number]")
    .replace(/\b([Mm]y (?:full |last |first |real |middle )?name(?:'s| is)|I am called|I'm called|(?:[Tt]hey|[Pp]eople) call me)\s+\p{L}[\p{L}'-]*(?:\s+(?!I\b)\p{Lu}[\p{L}'-]*)*/gu, "$1 [name]")
    .replace(/\b(\p{Lu}[\p{L}'.-]*\s+)+(Elementary|Primary|Middle|High|Academy|School)(\s+School)?\b/gu, "[school]");
  if (name.length > 1) out = out.replace(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "giu"), "[name]");
  return out;
}
