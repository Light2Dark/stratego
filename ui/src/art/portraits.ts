import { Rank } from "@stratego/engine";
import bomb from "./atlas/bomb.webp";
import captain from "./atlas/captain.webp";
import colonel from "./atlas/colonel.webp";
import flag from "./atlas/flag.webp";
import general from "./atlas/general.webp";
import lieutenant from "./atlas/lieutenant.webp";
import major from "./atlas/major.webp";
import marshal from "./atlas/marshal.webp";
import miner from "./atlas/miner.webp";
import scout from "./atlas/scout.webp";
import sergeant from "./atlas/sergeant.webp";
import spy from "./atlas/spy.webp";

export const portraits: Readonly<Record<Rank, string>> = {
  [Rank.Marshal]: marshal,
  [Rank.General]: general,
  [Rank.Colonel]: colonel,
  [Rank.Major]: major,
  [Rank.Captain]: captain,
  [Rank.Lieutenant]: lieutenant,
  [Rank.Sergeant]: sergeant,
  [Rank.Miner]: miner,
  [Rank.Scout]: scout,
  [Rank.Spy]: spy,
  [Rank.Bomb]: bomb,
  [Rank.Flag]: flag,
};
