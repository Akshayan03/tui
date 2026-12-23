import { setComfort, useComfort } from "../logic/comfort";
import { Toggle } from "./bits";

export function ComfortPicker() {
  const c = useComfort();
  return (
    <>
      <Toggle on={c.big} set={(big) => setComfort({ big })} title="Bigger text">Everything grows, buttons too.</Toggle>
      <Toggle on={c.calm} set={(calm) => setComfort({ calm })} title="Calm screen">No movement except the live picture, which is the practice.</Toggle>
      <Toggle on={c.contrast} set={(contrast) => setComfort({ contrast })} title="Stronger contrast">Darker lines and a plain background.</Toggle>
    </>
  );
}
