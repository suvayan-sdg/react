// One entry per lesson branch. Each new lesson branch adds one line here.
import Jsx from "./01-jsx.jsx";
import ComponentsAndProps from "./02-components-props.jsx";
import UseState from "./03-state.jsx";

export const lessons = [
  { id: "01-jsx", title: "01 · JSX", Component: Jsx },
  {
    id: "02-components-props",
    title: "02 · Components & props",
    Component: ComponentsAndProps,
  },
  { id: "03-state", title: "03 · useState", Component: UseState },
];
