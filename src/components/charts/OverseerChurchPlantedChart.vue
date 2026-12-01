<script setup lang="ts">
import * as d3 from "d3";
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useI18n } from "vue-i18n";

/* ================== SETUP ================== */
const { t, locale } = useI18n();

const props = withDefaults(
  defineProps<{
    data: any[];
  }>(),
  {},
);

const plantedColor = "#43a047";
const ytdColor = "#aed581";
const closedColor = "#bdbdbd";
const gridColor = "#e0e0e0";
const currentYear = new Date().getFullYear();

const chartRef = ref<HTMLElement | null>(null);
const tooltipRef = ref<HTMLElement | null>(null);
let svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null;

/* ================== MOBILE ================== */
const MIN_BAR_WIDTH = 48;
const isMobile = ref(false);

function updateBreakpoint() {
  isMobile.value = window.innerWidth < 768;
}

/* ================== TOOLTIP ================== */
const formatTooltipContent = (d: any) => {
  return `
    <div style="line-height: 1.5">
      <div class="mb-1"><b>${d.year}</b></div>
      ${t("chart.churchesPlantedLegend")}: <b>${d.count}</b><br>
      ${t("chart.churchesClosed")}: <b>${d.disabled}</b>
    </div>
  `;
};

function barFill(d: { year: number; count: number }) {
  if (d.year === currentYear && d.count > 0) return ytdColor;
  return plantedColor;
}

/* ================== DRAW ================== */
const drawChart = () => {
  const data = props.data || [];
  const container = chartRef.value;
  if (!container || data.length === 0) return;

  /* ===== ✅ NORMALIZE DATA (FIX CHUẨN) ===== */
  const normalizedData = data.map((d) => ({
    year: d.year,
    count: Number(d.count) || 0,
    disabled: Number(d.disabled_count) || 0,
    xKey: String(d.year),
    xLabel: String(d.year),
  }));

  const tooltip = d3.select(tooltipRef.value!);

  const wrapperWidth = container.parentElement?.clientWidth || container.clientWidth || 600;
  const contentWidth = isMobile.value
    ? Math.max(data.length * MIN_BAR_WIDTH, wrapperWidth)
    : wrapperWidth;

  const height = 460;
  const margin = { top: 16, right: 16, bottom: 36, left: 78 };
  const width = contentWidth;

  d3.select(container).selectAll("svg").remove();

  svg = d3.select(container).append("svg").attr("width", contentWidth).attr("height", height);

  /* ===== SCALE ===== */
  const x = d3
    .scaleBand()
    .domain(normalizedData.map((d) => d.xKey))
    .range([margin.left, width - margin.right])
    .paddingInner(0.4)
    .paddingOuter(0.2);

  const maxCount = d3.max(normalizedData, (d) => d.count) || 0;
  const maxClosed = d3.max(normalizedData, (d) => d.disabled) || 0;
  const peak = Math.max(maxCount, maxClosed, 1);
  const y = d3
    .scaleLinear()
    .domain([-peak, peak])
    .nice()
    .range([height - margin.bottom, margin.top]);

  /* ===== GRID ===== */
  const yAxisGrid = d3
    .axisLeft(y)
    .ticks(5)
    .tickSize(-width + margin.left + margin.right)
    .tickFormat(() => "");

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(yAxisGrid)
    .selectAll("line")
    .attr("stroke", gridColor);

  const moveTooltip = (event: MouseEvent) => {
    const containerEl = chartRef.value!;
    const tooltipEl = tooltipRef.value!;
    const [mouseX, mouseY] = d3.pointer(event, containerEl);
    const OFFSET = 12;
    let left = mouseX + OFFSET;
    if (left + tooltipEl.offsetWidth > containerEl.clientWidth) {
      left = mouseX - tooltipEl.offsetWidth - OFFSET;
    }
    let top = mouseY - tooltipEl.offsetHeight / 2;
    if (top < 0) top = 0;
    tooltip.style("left", `${left}px`).style("top", `${top}px`);
  };

  const bars = svg
    .selectAll("g.bar-group")
    .data(normalizedData)
    .join("g")
    .attr("class", "bar-group")
    .style("cursor", "pointer")
    .on("mouseover", function (_event, d) {
      const group = d3.select(this);
      const planted = barFill(d);
      group.select("rect.count").attr("fill", d3.color(planted)!.darker(0.6).toString());
      group.select("rect.disabled").attr("fill", d3.color(closedColor)!.darker(0.6).toString());
      tooltip.style("opacity", 1).html(formatTooltipContent(d));
    })
    .on("mousemove", function (event) {
      moveTooltip(event);
    })
    .on("mouseout", function (_event, d) {
      const group = d3.select(this);
      group.select("rect.count").attr("fill", barFill(d));
      group.select("rect.disabled").attr("fill", closedColor);
      tooltip.style("opacity", 0);
    });

  bars
    .filter((d) => d.count > 0)
    .append("rect")
    .attr("class", "count")
    .attr("x", (d) => x(d.xKey)!)
    .attr("y", (d) => y(d.count))
    .attr("width", x.bandwidth())
    .attr("height", (d) => y(0) - y(d.count))
    .attr("fill", (d) => barFill(d));

  bars
    .filter((d) => d.disabled > 0)
    .append("rect")
    .attr("class", "disabled")
    .attr("x", (d) => x(d.xKey)!)
    .attr("y", () => y(0))
    .attr("width", x.bandwidth())
    .attr("height", (d) => y(-d.disabled) - y(0))
    .attr("fill", closedColor);

  bars
    .filter((d) => d.count > 0)
    .append("text")
    .attr("class", "bar-value")
    .attr("x", (d) => x(d.xKey)! + x.bandwidth() / 2)
    .attr("y", (d) => {
      const barHeight = y(0) - y(d.count);
      return barHeight >= 16 ? y(d.count) + barHeight / 2 : y(d.count) - 8;
    })
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .style("font-size", "11px")
    .style("font-weight", "600")
    .style("fill", "#1c1c1e")
    .text((d) => d.count);

  bars
    .filter((d) => d.disabled > 0)
    .append("text")
    .attr("class", "bar-value")
    .attr("x", (d) => x(d.xKey)! + x.bandwidth() / 2)
    .attr("y", (d) => {
      const barHeight = y(-d.disabled) - y(0);
      return barHeight >= 16 ? y(0) + barHeight / 2 : y(-d.disabled) + 12;
    })
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .style("font-size", "11px")
    .style("font-weight", "600")
    .style("fill", "#1c1c1e")
    .text((d) => `-${d.disabled}`);

  /* ===== X AXIS (KHÔNG rotate) ===== */
  const xAxis = d3
    .axisBottom(x)
    .tickFormat((key) => {
      const item = normalizedData.find((d) => d.xKey === key);
      return item ? item.xLabel : "";
    })
    .tickSize(0)
    .tickPadding(10);

  const xAxisGroup = svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(xAxis);

  xAxisGroup.selectAll("text").style("text-anchor", "middle").style("font-size", "11px");

  svg
    .append("line")
    .attr("x1", margin.left)
    .attr("x2", width - margin.right)
    .attr("y1", y(0))
    .attr("y2", y(0))
    .attr("stroke", "#9aa0a6");

  const [yMin, yMax] = y.domain();
  const axisTitle = (label: string, from: number, to: number) => {
    svg!
      .append("text")
      .attr("transform", `translate(16, ${(y(from) + y(to)) / 2}) rotate(-90)`)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .style("font-size", "12px")
      .style("fill", "#666")
      .text(label);
  };
  axisTitle(t("chart.numberOfChurchesPlanted"), 0, yMax);
  axisTitle(t("chart.numberOfChurchesClosed"), yMin, 0);

  /* ===== Y AXIS ===== */
  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(6).tickFormat((value) => `${Number(value)}`))
    .selectAll("text")
    .style("font-size", "11px");
};

/* ================== LIFE ================== */
function handleResize() {
  updateBreakpoint();
  drawChart();
}

onMounted(() => {
  updateBreakpoint();
  window.addEventListener("resize", handleResize);
  nextTick(drawChart);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleResize);
});

watch(
  () => props.data,
  async () => {
    await nextTick();
    drawChart();
  },
  { deep: true },
);

// Axis/tooltip text is drawn imperatively via D3, so redraw when the language changes.
watch(locale, () => nextTick(drawChart));
</script>

<template>
  <div class="pa-4">
    <div class="chart-scroll-wrapper">
      <div
        ref="chartRef"
        style="height: 460px; position: relative"
      >
        <div
          ref="tooltipRef"
          class="chart-tooltip"
          style="opacity: 0; position: absolute"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
