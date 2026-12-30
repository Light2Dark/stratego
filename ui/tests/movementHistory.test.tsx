import { Player, Rank } from "@stratego/engine";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vite-plus/test";
import { BoardView } from "../src/components/BoardView.js";
import { DEFAULT_RECALL_TOGGLES, seedRecallFromBoard } from "../src/recall/index.js";
import { playingBoard } from "./helpers.js";

it("shows a hidden opponent's ordered moves without exposing its rank", async () => {
  const user = userEvent.setup();
  const coord = { row: 4, col: 1 };
  const { board } = playingBoard([{ id: "enemy", coord, owner: Player.Blue, rank: Rank.Scout }]);
  const recall = seedRecallFromBoard(board);
  const props = {
    board,
    human: Player.Red,
    selected: null,
    legal: [],
    setupHighlight: false,
    lastMove: null,
    scheme: "default" as const,
    revealingCombat: false,
    recall: {
      ...recall,
      paths: {
        enemy: { coords: [{ row: 2, col: 1 }, coord, { row: 4, col: 0 }, coord], frozen: false },
      },
    },
    onCell: () => {},
  };
  const { rerender } = render(
    <BoardView {...props} toggles={{ ...DEFAULT_RECALL_TOGGLES, movementHistory: true }} />,
  );
  const enemy = screen.getByRole("button", { name: /opponent piece, hidden/ });
  await user.hover(enemy);
  expect(screen.queryByRole("status")).toBeNull();
  await user.keyboard("{Shift>}");
  expect(screen.getByRole("status")).toHaveTextContent(/down 2.*left 1.*right 1/);
  expect(enemy.querySelector("img")).toBeNull();
  expect(enemy).not.toHaveAccessibleName(/scout/i);
  await user.keyboard("{/Shift}");
  expect(screen.queryByRole("status")).toBeNull();
  await user.pointer({ target: enemy, keys: "[MouseRight]" });
  await user.unhover(enemy);
  expect(screen.getByText("3 moves")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Next move" }));
  expect(screen.getByText("1/3 · down 2")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Next move" }));
  expect(screen.getByText("2/3 · left 1")).toBeVisible();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("status")).toBeNull();
  rerender(<BoardView {...props} toggles={DEFAULT_RECALL_TOGGLES} />);
  await user.hover(enemy);
  expect(screen.queryByRole("status")).toBeNull();
});
