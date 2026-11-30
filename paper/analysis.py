"""Statistics, tables and figures for the paper.

    python3 paper/analysis.py

Reads the CSV files in data/ and writes paper/figures/*.pdf, paper/tables/*.tex and
paper/results.txt. Every number in the paper comes from this script's output.

Uncertainty: a chase is determined by its seed (starting point and traffic), and each
seed is reused for every configuration. Chases that share a seed are therefore not
independent, so intervals come from a bootstrap that resamples the 40 seeds, and
comparisons use a sign-flip permutation test on the 40 per-seed differences.
"""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy import stats

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
FIG = ROOT / "paper" / "figures"
TAB = ROOT / "paper" / "tables"
FIG.mkdir(exist_ok=True)
TAB.mkdir(exist_ok=True)
rng = np.random.default_rng(20261130)
out_lines: list[str] = []


def say(*parts: object) -> None:
    line = " ".join(str(p) for p in parts)
    print(line)
    out_lines.append(line)


plt.rcParams.update({
    "font.family": "serif",
    "font.serif": ["Times New Roman", "Liberation Serif", "DejaVu Serif"],
    "mathtext.fontset": "stix",
    "font.size": 8,
    "axes.titlesize": 8.5,
    "axes.labelsize": 8,
    "legend.fontsize": 7,
    "xtick.labelsize": 7.5,
    "ytick.labelsize": 7.5,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.linewidth": 0.6,
    "grid.linewidth": 0.4,
    "grid.color": "#d9d9d9",
    "lines.linewidth": 1.4,
    "lines.markersize": 4,
    "pdf.fonttype": 42,
    "savefig.bbox": "tight",
    "savefig.pad_inches": 0.02,
})
# Fixed colour, marker and dash per entity, so every figure reads the same way and
# survives greyscale printing.
STYLE = {
    "highway": ("#2a78d6", "o", "-"),
    "straight": ("#eb6834", "s", "--"),
    "run": ("#1baf7a", "^", "-."),
    "weave": ("#eda100", "D", ":"),
    "hide": ("#e87ba4", "v", (0, (5, 1.5))),
    "swap": ("#008300", "P", (0, (3, 1, 1, 1))),
    "search": ("#2a78d6", "o", "-"),
    "psychic": ("#eb6834", "s", "--"),
    "heat": ("#1baf7a", "^", "-."),
}
PLAN = {
    "highway": "Highway",
    "straight": "Straight line",
    "run": "Break sight, keep moving",
    "weave": "Turn at every junction",
    "hide": "Break sight, hide",
    "swap": "Break sight, switch cars",
}
KNOW = {"psychic": "Omniscient", "search": "Line of sight", "heat": "Search area"}
PLANS5 = ["highway", "straight", "run", "weave", "hide"]


# ---------------------------------------------------------------- helpers
def seed_matrix(frame: pd.DataFrame) -> np.ndarray:
    """Per-seed escape share (one value per seed, averaged over whatever else varies)."""
    return frame.groupby("seed").esc.mean().sort_index().to_numpy()


def boot_ci(per_seed: np.ndarray, reps: int = 10000) -> tuple[float, float]:
    idx = rng.integers(0, len(per_seed), size=(reps, len(per_seed)))
    means = per_seed[idx].mean(axis=1)
    lo, hi = np.percentile(means, [2.5, 97.5])
    return float(lo), float(hi)


def rate(frame: pd.DataFrame) -> tuple[float, float, float, int]:
    per_seed = seed_matrix(frame)
    lo, hi = boot_ci(per_seed)
    # A bootstrap cannot see past a cell where every seed agrees. Fall back to the exact
    # binomial bound for 0 (or all) of the seeds: 1 - 0.025^(1/n).
    edge = 1 - 0.025 ** (1 / len(per_seed))
    if per_seed.max() == 0:
        hi = edge
    if per_seed.min() == 1:
        lo = 1 - edge
    return 100 * frame.esc.mean(), 100 * lo, 100 * hi, len(frame)


def sign_flip(a: pd.DataFrame, b: pd.DataFrame, reps: int = 100000) -> tuple[float, float]:
    """Mean per-seed difference a - b in percentage points, and a two-sided p-value."""
    diff = seed_matrix(a) - seed_matrix(b)
    observed = diff.mean()
    if not diff.any():
        return 0.0, 1.0
    flips = rng.choice([-1.0, 1.0], size=(reps, len(diff)))
    null = (flips * diff).mean(axis=1)
    p = (np.sum(np.abs(null) >= abs(observed) - 1e-12) + 1) / (reps + 1)
    return 100 * observed, float(p)


def holm(ps: list[float]) -> list[float]:
    order = np.argsort(ps)
    adjusted = np.empty(len(ps))
    running = 0.0
    for rank, i in enumerate(order):
        running = max(running, (len(ps) - rank) * ps[i])
        adjusted[i] = min(1.0, running)
    return adjusted.tolist()


def fmt_p(p: float) -> str:
    return "$<$0.001" if p < 0.001 else f"{p:.3f}"


# ---------------------------------------------------------------- 1. routing
say("== Routing ==")
bench = pd.read_csv(DATA / "routing-bench.csv")
bench["node_ratio"] = bench.nodes_full / bench.nodes_coarse
bench["work_ratio"] = bench.avg_searched_full / bench.avg_searched_coarse
bench["time_ratio"] = bench.ms_per_route_full / bench.ms_per_route_coarse
say(bench[["intersections", "nodes_full", "nodes_coarse", "node_ratio", "avg_searched_full", "avg_searched_coarse", "work_ratio", "time_ratio", "routes_identical"]].round(2).to_string(index=False))
say("work ratio range", bench.work_ratio.min().round(2), bench.work_ratio.max().round(2), "node ratio range", bench.node_ratio.min().round(2), bench.node_ratio.max().round(2))
slope_full = np.polyfit(np.log(bench.nodes_full), np.log(bench.avg_searched_full), 1)[0]
slope_coarse = np.polyfit(np.log(bench.nodes_coarse), np.log(bench.avg_searched_coarse), 1)[0]
say(f"log-log slope of expansions against graph size: full {slope_full:.3f}, coarse {slope_coarse:.3f}")
say("share of the graph expanded per query: full", (bench.avg_searched_full / bench.nodes_full).round(3).tolist(), "coarse", (bench.avg_searched_coarse / bench.nodes_coarse).round(3).tolist())

rows = []
for r in bench.itertuples():
    rows.append(
        f"{r.intersections:,} & {r.nodes_full:,} & {r.nodes_coarse:,} & {r.avg_searched_full:,} & {r.avg_searched_coarse:,} & "
        f"{r.work_ratio:.1f}$\\times$ & {r.ms_per_route_full:.2f} & {r.ms_per_route_coarse:.2f} & {r.routes_identical.replace('/', ' / ')} \\\\"
    )
(TAB / "routing.tex").write_text("\n".join(rows) + "\n")

fig, axes = plt.subplots(1, 2, figsize=(5.5, 2.05))
ax = axes[0]
ax.plot(bench.intersections, bench.avg_searched_full, color="#eb6834", marker="s", ls="--", label="Full graph")
ax.plot(bench.intersections, bench.avg_searched_coarse, color="#2a78d6", marker="o", ls="-", label="Decision graph")
ax.set_xscale("log")
ax.set_yscale("log")
ax.set_xlabel("Intersections in the city")
ax.set_ylabel("Nodes expanded per route")
ax.grid(True, which="major")
ax.text(bench.intersections.iloc[2], bench.avg_searched_full.iloc[2] * 1.5, "Full graph", ha="right", va="bottom", fontsize=7)
ax.text(bench.intersections.iloc[3], bench.avg_searched_coarse.iloc[3] * 0.6, "Decision graph", ha="left", va="top", fontsize=7)
ax.set_title("(a) Search work", loc="left")
ax = axes[1]
ax.plot(bench.intersections, bench.work_ratio, color="#2a78d6", marker="o", ls="-", label="Search work saved")
ax.plot(bench.intersections, bench.node_ratio, color="#6b6b6b", marker="x", ls=":", label="Graph size ratio")
ax.set_xscale("log")
ax.set_ylim(0, 10)
ax.set_xlabel("Intersections in the city")
ax.set_ylabel("Full / decision graph")
ax.grid(True, which="major")
ax.legend(frameon=False, loc="lower right")
ax.set_title("(b) Reduction factor", loc="left")
fig.tight_layout(w_pad=2)
fig.savefig(FIG / "routing.pdf")
plt.close(fig)

# ---------------------------------------------------------------- 2. spawn counting
say("\n== Spawn counting ==")
spawn = pd.read_csv(DATA / "spawn-counting.csv")
wide = spawn.pivot(index="seed", columns="mode")
for col, label in [("ground_cars_within_60m", "ground cars within 60 m of the highway"), ("ground_cars_elsewhere", "ground cars elsewhere"), ("highway_cars", "cars on the highway"), ("mean_cars", "all cars in the bubble")]:
    radial = wide[col]["radial"].to_numpy()
    path = wide[col]["path"].to_numpy()
    diff = radial - path
    t = stats.ttest_rel(radial, path)
    half = stats.t.ppf(0.975, len(diff) - 1) * diff.std(ddof=1) / np.sqrt(len(diff))
    w = stats.wilcoxon(radial, path)
    say(f"{label}: radial {radial.mean():.1f} (sd {radial.std(ddof=1):.1f}), path {path.mean():.1f} (sd {path.std(ddof=1):.1f}), "
        f"diff {diff.mean():+.1f} [{diff.mean() - half:+.1f}, {diff.mean() + half:+.1f}] = {100 * diff.mean() / path.mean():+.1f}%, "
        f"paired t({len(diff) - 1})={t.statistic:.2f} p={t.pvalue:.4g}, Wilcoxon p={w.pvalue:.4g}, seeds with radial<path: {(diff < 0).sum()}/{len(diff)}")
say("wrong refusals per 5 min run (radial):", wide["wrong_refusals"]["radial"].describe().round(0).to_dict())
say("wrong refusals (path):", wide["wrong_refusals"]["path"].sum())

events = pd.read_csv(DATA / "spawn-events.csv")
refused = events[(events["mode"] == "radial") & (events.kind == "wronglyFull")]
spawned = events[(events["mode"] == "path") & (events.kind == "spawned")]
say("n wrong refusals", refused["count"].sum(), "n successful spawns (path)", spawned["count"].sum())


def share_within(frame: pd.DataFrame, limit: int) -> float:
    return frame.loc[frame.distance_bin_m < limit, "count"].sum() / frame["count"].sum()


def median_bin(frame: pd.DataFrame) -> int:
    by = frame.groupby("distance_bin_m")["count"].sum().sort_index()
    return int(by.index[(by.cumsum() >= by.sum() / 2).argmax()])


for limit in (60, 90, 120):
    ref = [share_within(g, limit) for _, g in refused.groupby("seed")]
    sp = [share_within(g, limit) for _, g in spawned.groupby("seed")]
    say(f"within {limit} m of the highway: wrong refusals {100 * share_within(refused, limit):.1f}% "
        f"(per-seed range {100 * min(ref):.0f} to {100 * max(ref):.0f}), "
        f"all successful spawns {100 * share_within(spawned, limit):.1f}% "
        f"(per-seed range {100 * min(sp):.0f} to {100 * max(sp):.0f})")
say("median 10 m bin: refusals", median_bin(refused), "spawns", median_bin(spawned))
say("refusals by bin (share %):", (100 * refused.groupby("distance_bin_m")["count"].sum() / refused["count"].sum()).round(1).to_dict())
say("spawns by bin (share %):", (100 * spawned.groupby("distance_bin_m")["count"].sum() / spawned["count"].sum()).round(1).to_dict())

fig, axes = plt.subplots(1, 2, figsize=(5.5, 2.05), gridspec_kw={"width_ratios": [1.5, 1]})
ax = axes[0]
bins = np.arange(0, 400, 20)
ax.hist(spawned.distance_bin_m + 5, weights=spawned["count"], bins=bins, density=True, color="#bdbdbd", edgecolor="white", linewidth=0.4, label="Every spawn, road-distance counting")
ax.hist(refused.distance_bin_m + 5, weights=refused["count"], bins=bins, density=True, histtype="step", color="#eb6834", linewidth=1.3, label="Wrong refusals, straight-line counting")
ax.set_xlabel("Distance from the elevated highway (m)")
ax.set_ylabel("Density")
ax.set_yticks([])
ax.set_ylim(0, ax.get_ylim()[1] * 1.35)
ax.legend(frameon=False, loc="upper right")
ax.set_title("(a) Where the bug refuses a spawn", loc="left")
ax = axes[1]
near = wide["ground_cars_within_60m"]
for seed in near.index:
    ax.plot([0, 1], [near["path"][seed], near["radial"][seed]], color="#9a9a9a", linewidth=0.7, marker="o", markersize=2.5)
ax.plot([0, 1], [near["path"].mean(), near["radial"].mean()], color="#2a78d6", linewidth=1.8, marker="o", markersize=5)
ax.set_xlim(-0.35, 1.35)
ax.set_xticks([0, 1])
ax.set_xticklabels(["Road\ndistance", "Straight\nline"])
ax.set_ylabel("Cars within 60 m of the highway")
ax.set_ylim(0, None)
ax.grid(True, axis="y")
ax.set_title("(b) Traffic beside it", loc="left")
fig.tight_layout(w_pad=2)
fig.savefig(FIG / "spawn.pdf")
plt.close(fig)

# ---------------------------------------------------------------- 3. weather
say("\n== Weather ==")
weather = pd.read_csv(DATA / "weather.csv").pivot(index="seed", columns="weather", values="mean_speed_kmh")
diff = (weather.rain - weather.dry).to_numpy()
half = stats.t.ppf(0.975, len(diff) - 1) * diff.std(ddof=1) / np.sqrt(len(diff))
say(f"dry {weather.dry.mean():.1f} (sd {weather.dry.std(ddof=1):.2f}), rain {weather.rain.mean():.1f} (sd {weather.rain.std(ddof=1):.2f}), "
    f"diff {diff.mean():.1f} [{diff.mean() - half:.1f}, {diff.mean() + half:.1f}] km/h = {100 * diff.mean() / weather.dry.mean():.1f}%, "
    f"paired t p={stats.ttest_rel(weather.rain, weather.dry).pvalue:.3g}")

# ---------------------------------------------------------------- 4. chases
say("\n== Chases ==")
chases = pd.read_csv(DATA / "chase-results.csv")
chases["esc"] = (chases.outcome == "escaped").astype(float)
say("rows", len(chases), chases.groupby("knowledge").size().to_dict(), "seeds", chases.seed.nunique())
say("outcomes by knowledge:\n", chases.groupby(["knowledge", "end"]).size().unstack().to_string())
say("how failed chases end, by stars (all modes):\n", chases[chases.end != "escaped"].groupby(["stars", "end"]).size().unstack(fill_value=0).to_string())
common = chases[chases.flee.isin(PLANS5)]

say("\nEscape rate by police tactic (five common plans):")
for know in KNOW:
    cells = []
    for cops in ["chase", "intercept", "roadblock"]:
        m, lo, hi, n = rate(common[(common.knowledge == know) & (common.cops == cops)])
        cells.append(f"{cops} {m:.1f} [{lo:.1f}, {hi:.1f}]")
    say(f"  {know}: " + "; ".join(cells))
    for other in ["intercept", "roadblock"]:
        d, p = sign_flip(common[(common.knowledge == know) & (common.cops == other)], common[(common.knowledge == know) & (common.cops == "chase")])
        say(f"     {other} minus chase: {d:+.1f} points, p={p:.3f}")
same = common.pivot_table(index=["knowledge", "stars", "flee", "seed"], columns="cops", values="esc")
say("  share of situations where all three police tactics give the same outcome:", f"{100 * (same.nunique(axis=1) == 1).mean():.1f}%")

# Pooled table: knowledge x stars over the five common plans.
say("\nEscape rate by knowledge and stars, five common plans, % [95% seed-bootstrap interval]:")
pooled: dict[tuple[str, int], tuple[float, float, float, int]] = {}
for know in ["psychic", "search", "heat"]:
    for stars in range(1, 6):
        pooled[(know, stars)] = rate(common[(common.knowledge == know) & (common.stars == stars)])
    say(f"  {know}: " + "  ".join(f"{pooled[(know, s)][0]:.1f} [{pooled[(know, s)][1]:.0f}, {pooled[(know, s)][2]:.0f}]" for s in range(1, 6)), f"(n={pooled[(know, 1)][3]} per cell)")
say("  heat including swap:", "  ".join(f"{100 * chases[(chases.knowledge == 'heat') & (chases.stars == s)].esc.mean():.1f}" for s in range(1, 6)))
say("  overall, five common plans:", {k: round(100 * common[common.knowledge == k].esc.mean(), 1) for k in KNOW})

# Per-plan table.
cell: dict[tuple[str, str, int], tuple[float, float, float, int]] = {}
for know in ["psychic", "search", "heat"]:
    for plan in PLANS5 + (["swap"] if know == "heat" else []):
        for stars in range(1, 6):
            cell[(know, plan, stars)] = rate(chases[(chases.knowledge == know) & (chases.flee == plan) & (chases.stars == stars)])
say("\nEscape rate by plan, % [interval]:")
for know in ["psychic", "search", "heat"]:
    for plan in PLANS5 + (["swap"] if know == "heat" else []):
        say(f"  {know:8s}{plan:9s}" + "  ".join(f"{cell[(know, plan, s)][0]:5.1f} [{cell[(know, plan, s)][1]:3.0f},{cell[(know, plan, s)][2]:3.0f}]" for s in range(1, 6)))

lines = []
for know in ["psychic", "search", "heat"]:
    plans = PLANS5 + (["swap"] if know == "heat" else [])
    for i, plan in enumerate(plans):
        lead = f"\\multirow{{{len(plans) + 1}}}{{*}}{{{KNOW[know]}}}" if i == 0 else ""
        vals = " & ".join(f"{cell[(know, plan, s)][0]:.0f}\\,{{\\scriptsize[{cell[(know, plan, s)][1]:.0f},\\,{cell[(know, plan, s)][2]:.0f}]}}" for s in range(1, 6))
        lines.append(f"{lead} & {PLAN[plan]} & {vals} \\\\")
    vals = " & ".join(f"\\textbf{{{pooled[(know, s)][0]:.0f}}}\\,{{\\scriptsize[{pooled[(know, s)][1]:.0f},\\,{pooled[(know, s)][2]:.0f}]}}" for s in range(1, 6))
    lines.append(f" & \\emph{{Five common plans}} & {vals} \\\\")
    if know != "heat":
        lines.append("\\midrule")
(TAB / "escape.tex").write_text("\n".join(lines) + "\n")

# Planned comparisons, Holm-adjusted as one family.
say("\nPlanned comparisons (difference in escape rate, percentage points; sign-flip test over 40 seeds):")
tests: list[tuple[str, str, float, float]] = []


def pick(know: str, stars: int | None = None, plan: str | None = None, base: pd.DataFrame = chases) -> pd.DataFrame:
    f = base[base.knowledge == know]
    if stars is not None:
        f = f[f.stars == stars]
    if plan is not None:
        f = f[f.flee == plan]
    return f


for s in range(1, 6):
    tests.append((f"line of sight $-$ omniscient, all five plans, {s} star{'s' if s > 1 else ''}", "h1", *sign_flip(pick("search", s, base=common), pick("psychic", s, base=common))))
for s in (2, 3):
    tests.append((f"line of sight $-$ omniscient, hiding, {s} stars", "h2", *sign_flip(pick("search", s, "hide"), pick("psychic", s, "hide"))))
for s in range(2, 6):
    tests.append((f"highway $-$ hiding, line of sight, {s} stars", "h3", *sign_flip(pick("search", s, "highway"), pick("search", s, "hide"))))
for s in (1, 2, 3):
    tests.append((f"search area $-$ line of sight, hiding, {s} star{'s' if s > 1 else ''}", "h4", *sign_flip(pick("heat", s, "hide"), pick("search", s, "hide"))))
for s in (1, 2, 3):
    tests.append((f"switch cars $-$ hiding, search area, {s} star{'s' if s > 1 else ''}", "h5", *sign_flip(pick("heat", s, "swap"), pick("heat", s, "hide"))))
for s in (3, 5):
    tests.append((f"highway $-$ switch cars, search area, {s} stars", "h6", *sign_flip(pick("heat", s, "highway"), pick("heat", s, "swap"))))
adjusted = holm([t[3] for t in tests])
tlines = []
for (label, _, d, p), padj in zip(tests, adjusted):
    say(f"  {label}: {d:+.1f}, p={p:.5f}, Holm p={padj:.5f}")
    tlines.append(f"{label} & ${d:+.1f}$ & {fmt_p(padj)} \\\\")
(TAB / "tests.tex").write_text("\n".join(tlines) + "\n")
say("  smallest attainable p with 100,000 flips:", 1 / 100001, "; tests:", len(tests))

# Is highway the best plan in every mode and star level?
say("\nBest plan per mode and stars:")
for know in ["psychic", "search", "heat"]:
    plans = PLANS5 + (["swap"] if know == "heat" else [])
    say(f"  {know}: " + ", ".join(f"{s}: {max(plans, key=lambda p: cell[(know, p, s)][0])} ({max(cell[(know, p, s)][0] for p in plans):.1f})" for s in range(1, 6)))
say("  fast plans identical between search and heat?", {p: bool((pick("search", plan=p).sort_values(["stars", "cops", "seed"]).esc.to_numpy() == pick("heat", plan=p).sort_values(["stars", "cops", "seed"]).esc.to_numpy()).all()) for p in PLANS5})
say("  median seconds to escape by stars (search):", common[(common.knowledge == "search") & (common.esc == 1)].groupby("stars").seconds.median().round(1).to_dict())

# Figure: knowledge x stars.
fig, ax = plt.subplots(figsize=(3.0, 2.15))
for know in ["search", "heat", "psychic"]:
    color, marker, dash = STYLE[know]
    m = np.array([pooled[(know, s)][0] for s in range(1, 6)])
    lo = np.array([pooled[(know, s)][1] for s in range(1, 6)])
    hi = np.array([pooled[(know, s)][2] for s in range(1, 6)])
    ax.fill_between(range(1, 6), lo, hi, color=color, alpha=0.15, linewidth=0)
    ax.plot(range(1, 6), m, color=color, marker=marker, ls=dash, label=KNOW[know])
ax.set_xticks(range(1, 6))
ax.set_ylim(0, 100)
ax.set_xlabel("Wanted level (stars)")
ax.set_ylabel("Escape rate (%)")
ax.grid(True, axis="y")
ax.legend(frameon=False, loc="lower left", title="What the police know", title_fontsize=7)
fig.savefig(FIG / "knowledge.pdf")
plt.close(fig)

# Figure: plans, small multiples.
fig, axes = plt.subplots(1, 3, figsize=(5.5, 2.25), sharey=True)
for ax, know in zip(axes, ["psychic", "search", "heat"]):
    for plan in PLANS5 + (["swap"] if know == "heat" else []):
        color, marker, dash = STYLE[plan]
        ax.plot(range(1, 6), [cell[(know, plan, s)][0] for s in range(1, 6)], color=color, marker=marker, ls=dash, label=PLAN[plan], linewidth=1.2, markersize=3.5)
    ax.set_title(KNOW[know], loc="left")
    ax.set_xticks(range(1, 6))
    ax.set_ylim(-3, 103)
    ax.set_xlabel("Wanted level (stars)")
    ax.grid(True, axis="y")
axes[0].set_ylabel("Escape rate (%)")
handles, labels = axes[2].get_legend_handles_labels()
fig.legend(handles, labels, frameon=False, loc="lower center", ncol=3, bbox_to_anchor=(0.5, -0.17), handlelength=3.2)
fig.tight_layout(w_pad=1)
fig.savefig(FIG / "plans.pdf")
plt.close(fig)

# ---------------------------------------------------------------- 5. police speed
say("\n== Police speed sweep ==")
pace = pd.read_csv(DATA / "pace-sweep.csv")
pace["esc"] = (pace.outcome == "escaped").astype(float)
say((pace.groupby(["stars", "flee", "copPace"]).esc.mean() * 100).round(1).unstack().to_string())
say("n per point", pace.groupby(["stars", "flee", "copPace"]).size().unique())
fig, axes = plt.subplots(1, 2, figsize=(5.5, 2.0), sharey=True)
for ax, stars in zip(axes, [3, 5]):
    for plan in ["highway", "run", "hide"]:
        color, marker, dash = STYLE[plan]
        xs = sorted(pace.copPace.unique())
        ms, los, his = [], [], []
        for x in xs:
            m, lo, hi, _ = rate(pace[(pace.stars == stars) & (pace.flee == plan) & (pace.copPace == x)])
            ms.append(m)
            los.append(lo)
            his.append(hi)
        ax.fill_between(xs, los, his, color=color, alpha=0.13, linewidth=0)
        ax.plot(xs, ms, color=color, marker=marker, ls=dash, label=PLAN[plan])
        say(f"  {stars} stars {plan}: " + "  ".join(f"{m:.1f} [{lo:.0f},{hi:.0f}]" for m, lo, hi in zip(ms, los, his)))
    ax.axvline(1.6, color="#8a8a8a", linewidth=0.7, ls=":")
    ax.text(1.61, 101, "fugitive", fontsize=6.5, color="#5a5a5a", va="top")
    ax.set_title(f"{stars} stars", loc="left")
    ax.set_xticks(xs)
    ax.set_ylim(-3, 103)
    ax.set_xlabel("Police top speed (multiple of the limit)")
    ax.grid(True, axis="y")
axes[0].set_ylabel("Escape rate (%)")
axes[1].legend(frameon=False, loc="upper right")
fig.tight_layout(w_pad=1)
fig.savefig(FIG / "pace.pdf")
plt.close(fig)

(ROOT / "paper" / "results.txt").write_text("\n".join(out_lines) + "\n")
