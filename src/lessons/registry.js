// One entry per lesson branch. Each new lesson branch adds one line here.
import Jsx from "./01-jsx.jsx";
import ComponentsAndProps from "./02-components-props.jsx";
import UseState from "./03-state.jsx";
import Effects from "./04-effects.jsx";
import EventsAndForms from "./05-events-forms.jsx";
import StateShape from "./06-state-shape.jsx";
import Refs from "./07-refs.jsx";
import Context from "./08-context.jsx";
import Reducer from "./09-reducer.jsx";
import Performance from "./10-performance.jsx";
import CustomHooks from "./11-custom-hooks.jsx";
import PortalsBoundaries from "./12-portals-boundaries.jsx";
import FormsActions from "./13-forms-actions.jsx";
import MockBackend from "./14-mock-backend.jsx";
import DataFetching from "./15-data-fetching.jsx";
import SuspenseLazy from "./16-suspense-lazy.jsx";
import StructureA11y from "./17-structure-a11y.jsx";
import Testing from "./18-testing.jsx";

export const lessons = [
  { id: "01-jsx", title: "01 · JSX", Component: Jsx },
  {
    id: "02-components-props",
    title: "02 · Components & props",
    Component: ComponentsAndProps,
  },
  { id: "03-state", title: "03 · useState", Component: UseState },
  { id: "04-effects", title: "04 · useEffect", Component: Effects },
  { id: "05-events-forms", title: "05 · Events & forms", Component: EventsAndForms },
  { id: "06-state-shape", title: "06 · State shape", Component: StateShape },
  { id: "07-refs", title: "07 · Refs", Component: Refs },
  { id: "08-context", title: "08 · Context", Component: Context },
  { id: "09-reducer", title: "09 · useReducer", Component: Reducer },
  { id: "10-performance", title: "10 · Performance", Component: Performance },
  { id: "11-custom-hooks", title: "11 · Custom hooks", Component: CustomHooks },
  {
    id: "12-portals-boundaries",
    title: "12 · Portals & boundaries",
    Component: PortalsBoundaries,
  },
  { id: "13-forms-actions", title: "13 · Actions", Component: FormsActions },
  { id: "14-mock-backend", title: "14 · Mock backend", Component: MockBackend },
  { id: "15-data-fetching", title: "15 · Data fetching", Component: DataFetching },
  { id: "16-suspense-lazy", title: "16 · Lazy & Suspense", Component: SuspenseLazy },
  { id: "17-structure-a11y", title: "17 · Structure & a11y", Component: StructureA11y },
  { id: "18-testing", title: "18 · Testing", Component: Testing },
];
