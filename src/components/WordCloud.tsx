import { useEffect, useRef } from "react";
import cloud from "d3-cloud";
import * as d3 from "d3";
import type { WordFrequency } from "../utils/wordFrequency";
import type { ConflictGroup } from "../utils/conflictDetector";

interface Props {
  frequencies: WordFrequency[];
  conflictGroups: ConflictGroup[];
  canonicalWords?: Set<string>;
  onWordClick?: (word: string) => void;
}

const CONFLICT_COLOURS = [
  "#f87171", // red
  "#fb923c", // orange
  "#facc15", // yellow
  "#34d399", // green
  "#38bdf8", // sky
  "#a78bfa", // violet
  "#f472b6", // pink
  "#2dd4bf", // teal
];

const CANONICAL_COLOUR = "#fbbf24"; // amber — canonical API model terms
const DEFAULT_COLOUR = "#94a3b8";

export function WordCloud({
  frequencies,
  conflictGroups,
  canonicalWords,
  onWordClick,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!frequencies.length || !svgRef.current) return;

    const el = svgRef.current;
    const width = el.clientWidth || 800;
    const height = el.clientHeight || 500;

    // Build colour map: canonical > conflict group > default
    const wordColourMap = new Map<string, string>();
    conflictGroups.forEach((group, i) => {
      const colour = CONFLICT_COLOURS[i % CONFLICT_COLOURS.length];
      group.words.forEach((w) => {
        if (!wordColourMap.has(w)) wordColourMap.set(w, colour);
      });
    });
    // Canonical words override conflict colours — they are the ground truth
    canonicalWords?.forEach((w) => wordColourMap.set(w, CANONICAL_COLOUR));

    const maxCount = frequencies[0]?.count ?? 1;
    const minCount = frequencies[frequencies.length - 1]?.count ?? 1;
    const fontScale = d3
      .scaleLinear()
      .domain([minCount, maxCount])
      .range([12, 72])
      .clamp(true);

    // Ensure canonical words are always included even if they have low frequency
    const canonicalSet = canonicalWords ?? new Set<string>();
    const freqWords = new Set(frequencies.slice(0, 200).map((f) => f.word));
    const extraCanonical = Array.from(canonicalSet)
      .filter((w) => !freqWords.has(w))
      .map((w) => ({ word: w, count: 1, files: [] as string[] }));

    const allFreqs = [...frequencies.slice(0, 200), ...extraCanonical];

    const words = allFreqs.map((f) => ({
      text: f.word,
      size: fontScale(f.count),
      colour: wordColourMap.get(f.word) ?? DEFAULT_COLOUR,
      count: f.count,
      isCanonical: canonicalSet.has(f.word),
    }));

    cloud<(typeof words)[0]>()
      .size([width, height])
      .words(words)
      .padding(4)
      .rotate(() => (Math.random() > 0.7 ? 90 : 0))
      .font("Inter, sans-serif")
      .fontSize((d) => d.size)
      .on("end", (laid) => {
        d3.select(el).selectAll("*").remove();

        const g = d3
          .select(el)
          .append("g")
          .attr("transform", `translate(${width / 2},${height / 2})`);

        g.selectAll("text")
          .data(laid)
          .join("text")
          .style("font-size", (d) => `${d.size}px`)
          .style("font-family", "Inter, sans-serif")
          .style("font-weight", (d) =>
            d.isCanonical || d.size > 30 ? "700" : "500",
          )
          .style("fill", (d) => d.colour)
          .style("cursor", "pointer")
          // Underline canonical terms to make them stand out further
          .style("text-decoration", (d) =>
            d.isCanonical ? "underline" : "none",
          )
          .style("text-decoration-color", CANONICAL_COLOUR)
          .attr("text-anchor", "middle")
          .attr(
            "transform",
            (d) => `translate(${d.x},${d.y}) rotate(${d.rotate})`,
          )
          .text((d) => d.text ?? "")
          .append("title")
          .text((d) =>
            d.isCanonical
              ? `⚡ ${d.text} (canonical API term · ${d.count} uses)`
              : `${d.text} (${d.count})`,
          );

        if (onWordClick) {
          g.selectAll<SVGTextElement, (typeof laid)[0]>("text").on(
            "click",
            (_evt, d) => {
              onWordClick(d.text ?? "");
            },
          );
        }
      })
      .start();
  }, [frequencies, conflictGroups, canonicalWords, onWordClick]);

  return <svg ref={svgRef} className="w-full h-full" aria-label="Word cloud" />;
}
