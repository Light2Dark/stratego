import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vite-plus/test";
import { App } from "../src/App.js";
import { Providers } from "../src/Providers.js";

function renderApp() {
  return render(
    <Providers>
      <App />
    </Providers>,
  );
}

describe("App flow", () => {
  it("defaults to Midnight Atlas and restores the chosen background across sessions", async () => {
    const user = userEvent.setup();
    const first = renderApp();
    expect(screen.getByText("Game settings").closest("details")).not.toHaveAttribute("open");
    await user.click(screen.getByText("Game settings"));
    const background = screen.getByLabelText("Background");
    expect(background).toHaveDisplayValue("Midnight Atlas");
    await user.selectOptions(background, "Living Landscape");
    first.unmount();
    renderApp();
    await user.click(screen.getByText("Game settings"));
    expect(screen.getByLabelText("Background")).toHaveDisplayValue("Living Landscape");
    localStorage.removeItem("stratego.scene");
  });

  it("picks a side, auto-places an army, and starts a playable board", async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.getByRole("heading", { name: "Stratego" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play as Red, you move first" }));
    expect(window.location.pathname).toBe("/setup");

    expect(screen.getByRole("group", { name: "Pieces to place" })).toBeInTheDocument();
    const startButton = screen.getByRole("button", { name: "Start game" });
    expect(startButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Auto-place" }));
    expect(startButton).toBeEnabled();
    await user.click(startButton);
    expect(window.location.pathname).toBe("/game");
    expect(screen.getByText("Game settings").closest("details")).not.toHaveAttribute("open");
    expect(screen.queryByRole("button", { name: "New game" })).not.toBeInTheDocument();
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument();
    for (const side of ["red", "blue"]) {
      const strip = screen.getByRole("region", { name: side + " army remaining" });
      expect(within(strip).getAllByRole("button")).toHaveLength(12);
      expect(
        within(strip).getByRole("button", { name: /Scout .*8 of 8 remaining/ }),
      ).toBeInTheDocument();
    }

    const board = screen.getByRole("group", { name: "Stratego board" });
    expect(within(board).getAllByRole("button")).toHaveLength(100);
    expect(within(board).getAllByRole("button", { name: /, your / })).toHaveLength(40);

    const lakes = within(board).getAllByRole("button", { name: /, lake$/ });
    expect(lakes).toHaveLength(8);
    for (const lake of lakes) {
      expect(lake).toBeDisabled();
    }
  });

  it("toggles settings that expose notes and alternate rank labels", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("button", { name: "Play as Red, you move first" }));
    expect(screen.getByRole("region", { name: "Game settings" })).toBeVisible();

    expect(screen.queryByRole("group", { name: "Private notes" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Notes" }));

    const notes = screen.getByRole("group", { name: "Private notes" });
    const gameNote = within(notes).getByLabelText("Game note");
    await user.type(gameNote, "Watch the left flank");
    expect(gameNote).toHaveValue("Watch the left flank");

    const labels = screen.getByLabelText("Labels");
    await user.selectOptions(labels, "alternate");
    expect(labels).toHaveValue("alternate");
  });

  it("flips the board so a Blue player keeps their army at the bottom", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("button", { name: "Play as Blue, you move second" }));
    await user.click(screen.getByRole("button", { name: "Auto-place" }));

    const board = screen.getByRole("group", { name: "Stratego board" });
    const cells = within(board).getAllByRole("button");
    const yourCells = cells.filter((cell) => cell.getAttribute("aria-label")?.includes(", your "));
    expect(yourCells).toHaveLength(40);
    expect(
      cells.slice(0, 60).some((cell) => cell.getAttribute("aria-label")?.includes(", your ")),
    ).toBe(false);
    expect(cells[60]).toHaveAccessibleName(/, your /);
  });

  it("restores a saved match on its page and sends bare deep links home", async () => {
    const user = userEvent.setup();
    const first = renderApp();
    await user.click(screen.getByRole("button", { name: "Play as Red, you move first" }));
    await user.click(screen.getByRole("button", { name: "Auto-place" }));
    await user.click(screen.getByRole("button", { name: "Start game" }));
    expect(window.location.pathname).toBe("/game");
    first.unmount();

    renderApp();
    expect(screen.getByRole("group", { name: "Stratego board" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "red army remaining" })).toBeInTheDocument();
  });

  it("redirects missing matches back to the picker", () => {
    window.history.replaceState(null, "", "/setup");
    renderApp();
    expect(window.location.pathname).toBe("/");
    expect(screen.getByRole("button", { name: "Play as Red, you move first" })).toBeInTheDocument();
  });
});
