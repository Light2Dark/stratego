import { describe, expect, it } from "vite-plus/test";
import {
  CLASSIC_ARMY,
  Player,
  Rank,
  autoPlaceClassicArmy,
  confirmSetup,
  createGame,
  expectedArmySize,
  isSetupComplete,
  placePiece,
  clearPlacement,
  setupRows,
} from "../src/index.js";
import { clearCell, getCell, placePieceOnBoard } from "../src/board.js";
import { must } from "./helpers.js";

describe("placement validation", () => {
  it("classic army totals 40 pieces", () => {
    expect(expectedArmySize()).toBe(40);
    expect(Object.values(CLASSIC_ARMY).reduce((a, b) => a + b, 0)).toBe(40);
  });

  it("Red places in rows 6–9; Blue in rows 0–3", () => {
    expect(setupRows(Player.Red)).toEqual([6, 7, 8, 9]);
    expect(setupRows(Player.Blue)).toEqual([0, 1, 2, 3]);
  });

  it("rejects placement outside setup zone and on lakes", () => {
    const state = createGame();
    const mid = placePiece(state, Player.Red, { row: 5, col: 0 }, Rank.Scout);
    expect(mid.ok).toBe(false);
    if (!mid.ok) expect(mid.error.code).toBe("invalid_placement_zone");

    const lake = placePiece(state, Player.Blue, { row: 4, col: 2 }, Rank.Bomb);
    expect(lake.ok).toBe(false);
    if (!lake.ok) expect(lake.error.code).toBe("lake_square");

    const enemyZone = placePiece(state, Player.Red, { row: 0, col: 0 }, Rank.Flag);
    expect(enemyZone.ok).toBe(false);
  });

  it("enforces rank quotas", () => {
    let state = createGame();
    state = must(placePiece(state, Player.Red, { row: 9, col: 0 }, Rank.Marshal));
    const second = placePiece(state, Player.Red, { row: 9, col: 1 }, Rank.Marshal);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe("rank_quota_exceeded");
  });

  it("allows clear and re-place during setup", () => {
    let state = createGame();
    state = must(placePiece(state, Player.Red, { row: 9, col: 0 }, Rank.Flag));
    state = must(clearPlacement(state, Player.Red, { row: 9, col: 0 }));
    state = must(placePiece(state, Player.Red, { row: 9, col: 0 }, Rank.Bomb));
    expect(isSetupComplete(state.board, Player.Red)).toBe(false);
  });

  it("confirmSetup requires full army; both confirms start play", () => {
    let state = createGame();
    const early = confirmSetup(state, Player.Red);
    expect(early.ok).toBe(false);
    if (!early.ok) expect(early.error.code).toBe("setup_incomplete");

    state = must(autoPlaceClassicArmy(state, Player.Red));
    expect(isSetupComplete(state.board, Player.Red)).toBe(true);
    state = must(confirmSetup(state, Player.Red));
    expect(state.phase).toBe("setup");

    state = must(autoPlaceClassicArmy(state, Player.Blue));
    state = must(confirmSetup(state, Player.Blue));
    expect(state.phase).toBe("playing");
    expect(state.turn).toBe(Player.Red);
  });

  it("rejects placement after confirm", () => {
    let state = createGame();
    state = must(autoPlaceClassicArmy(state, Player.Red));
    state = must(confirmSetup(state, Player.Red));
    const again = placePiece(state, Player.Red, { row: 9, col: 0 }, Rank.Scout);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error.code).toBe("setup_already_confirmed");
  });

  it("isSetupComplete requires all pieces in setup zone", () => {
    let state = createGame();
    state = must(autoPlaceClassicArmy(state, Player.Red));
    expect(isSetupComplete(state.board, Player.Red)).toBe(true);

    const from = { row: 9, col: 0 };
    const cell = getCell(state.board, from);
    expect(cell?.kind).toBe("piece");
    if (cell?.kind !== "piece") return;
    let board = clearCell(state.board, from);
    board = placePieceOnBoard(board, { row: 5, col: 0 }, cell.piece);
    expect(isSetupComplete(board, Player.Red)).toBe(false);
  });
});
