import { createPiece, Player, Rank, type MoveEvent } from "@stratego/engine";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vite-plus/test";
import { BoardView } from "../src/components/BoardView.js";
import {
  applyMoveToRecall,
  DEFAULT_RECALL_TOGGLES,
  emptyRecallMemory,
} from "../src/recall/index.js";
import { playingBoard } from "./helpers.js";

it("stages a scout tie beside the defender, then leaves each army's last mark", () => {
  const attacker = createPiece("r", Player.Red, Rank.Scout);
  const defender = createPiece("b", Player.Blue, Rank.Scout);
  const move: MoveEvent = {
    from: { row: 6, col: 0 },
    to: { row: 3, col: 0 },
    mover: attacker,
    combat: { kind: "both_die", attacker, defender },
  };
  const previous = applyMoveToRecall(emptyRecallMemory(), {
    from: { row: 3, col: 1 },
    to: move.to,
    mover: defender,
    combat: null,
  });
  const props = {
    board: playingBoard([]).board,
    human: Player.Red,
    selected: null,
    legal: [],
    setupHighlight: false,
    lastMove: move,
    scheme: "default" as const,
    recall: applyMoveToRecall(previous, move),
    toggles: DEFAULT_RECALL_TOGGLES,
    onCell: () => {},
  };
  const { rerender, container } = render(<BoardView {...props} revealingCombat />);
  expect(screen.getByRole("button", { name: /Row 5, column 1, your Scout/ })).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /Row 4, column 1, opponent Scout/ }),
  ).toBeInTheDocument();
  expect(container.querySelectorAll(".fighter.defeated")).toHaveLength(2);
  rerender(<BoardView {...props} revealingCombat={false} />);
  expect(container.querySelector(".piece")).toBeNull();
  expect(container.querySelectorAll(".move-mark")).toHaveLength(2);
  expect(container.querySelector(".move-mark.red .crossed-swords")).toBeInTheDocument();
  expect(container.querySelector(".move-mark.blue .crossed-swords")).toBeNull();
});
