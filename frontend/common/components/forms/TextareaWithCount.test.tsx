import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { TextareaWithCount } from "./TextareaWithCount";

function Controlled({ max = 10 }: { max?: number }) {
  const [value, setValue] = useState("");
  return (
    <TextareaWithCount
      aria-label="Reason"
      maxLength={max}
      value={value}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}

describe("TextareaWithCount", () => {
  it("counts characters as you type when controlled", () => {
    render(<Controlled max={30} />);
    expect(screen.getByText("0/30 Characters")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Reason"), {
      target: { value: "Team is out" },
    });

    expect(screen.getByText("11/30 Characters")).toBeInTheDocument();
  });

  it("counts characters when uncontrolled", () => {
    render(
      <TextareaWithCount
        aria-label="Note"
        maxLength={500}
        defaultValue="Hello"
      />
    );
    expect(screen.getByText("5/500 Characters")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Note"), {
      target: { value: "Hello there" },
    });

    expect(screen.getByText("11/500 Characters")).toBeInTheDocument();
  });

  it("sets maxLength on the textarea so input stops at the limit", () => {
    render(<Controlled max={30} />);
    expect(screen.getByLabelText("Reason")).toHaveAttribute("maxLength", "30");
  });

  it("links the counter to the textarea for screen readers", () => {
    render(
      <TextareaWithCount
        id="reason"
        aria-label="Reason"
        aria-describedby="reason-hint"
        maxLength={30}
      />
    );
    expect(screen.getByLabelText("Reason")).toHaveAttribute(
      "aria-describedby",
      "reason-hint reason-count"
    );
  });
});
