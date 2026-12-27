import { faceOf } from "../logic/faces";
import { switchTo, useKids } from "../logic/store";
import { go } from "../ui/bits";
import { Icon } from "../ui/Icon";

const KEY = "who";
/** Asked once each time Tui is opened, so nobody practices as their brother or sister by mistake. */
export const asksWho = () => sessionStorage.getItem(KEY) === null;
export const answered = () => sessionStorage.setItem(KEY, "1");

export function Who({ done }: { done: () => void }) {
  const kids = useKids();
  return (
    <main className="kid center who">
      <h1>Who's playing?</h1>
      <div className="faces">
        {kids.map((k, i) => (
          <button key={k.kid} className="face-pick" onClick={() => { if (!switchTo(k.kid)) return; answered(); done(); go("home"); }}>
            <span aria-hidden="true">{faceOf(k, i)}</span>
            <strong>{k.child!.nickname}</strong>
          </button>
        ))}
      </div>
      <button className="link" onClick={() => go("new")}><Icon name="plus" /> Add a child</button>
    </main>
  );
}
