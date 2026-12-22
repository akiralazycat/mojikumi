import type { Dictionary } from "../../content";
import { Playground } from "../playground/playground";

export function PlaygroundPage({ dictionary }: { dictionary: Dictionary }) {
  return (
    <main className="page-shell">
      <header className="page-intro page-intro-compact">
        <h1>{dictionary.playground.heading}</h1>
        <p>{dictionary.playground.lead}</p>
      </header>
      <Playground dictionary={dictionary} />
    </main>
  );
}
