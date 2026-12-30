import { useConceptState } from "./Concept.state";
import { ConceptView } from "./Concept.view";

export const Concept = () => <ConceptView {...useConceptState()} />;
