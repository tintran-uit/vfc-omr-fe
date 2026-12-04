<script setup lang="ts">
import * as d3 from "d3";
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useTheme } from "vuetify";
import { useI18n } from "vue-i18n";
import { formatDate } from "@/helpers/dateTimeHelper";

/* ================== SETUP ================== */
const theme = useTheme();
const { t, locale } = useI18n();

const props = withDefaults(
  defineProps<{
    data: any[];
    title?: string;
  }>(),
  { title: "Visit Graph 2" },
);

const barColor = theme.current.value.colors.chartVisit || "#B5282E";
const gridColor = "#aaaaaa";

const chartRef = ref<HTMLElement | null>(null);
const tooltipRef = ref<HTMLElement | null>(null);
let svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null;

/* ================== MOBILE SCROLL CONFIG ================== */
const MIN_BAR_WIDTH = 48;
const isMobile = ref(false);

function updateBreakpoint() {
  isMobile.value = window.innerWidth < 768;
}

/* ================== TOOLTIP ================== */
const formatTooltipContent = (d: any) => {
  const churches = d.churchNames
    ? `<br><span style="white-space:normal;display:block;max-width:260px">${t("chart.churchNames")}: <b>${d.churchNames}</b></span>`
    : "";

  return `
    <div style="line-height: 1.5">
      <div class="mb-1"><b>${t("chart.visits")}</b></div>
      ${t("chart.week")}: <strong>${d.week} - ${d.year}</strong><br>
      ${t("chart.weekEnding")}: <strong>${d.xLabel}</strong><br>
      ${t("chart.visits")}: <b>${d.visits}</b>${churches}
    </div>
  `;
};

/* ================== DRAW CHART ================== */
const drawChart = () => {
  const data = props.data || [];
  const container = chartRef.value;
  if (!container || data.length === 0) return;

  /* ===== NORMALIZE DATA (CHỈ SỬA CHỖ NÀY) ===== */
  const normalizedData = data.map((d) => {
    return {
      ...d,
      year: d.week_key?.year,
      week: d.week_key?.week,
      visits: Number(d.visit_days) || 0,
      churchNames: String(d.church_names || "").trim(),
      xKey: `${d.week_key?.year}-W${d.week_key?.week}`,
      xLabel: formatDate(d.dates, "DD MMM ’YY"),
    };
  });

  const tooltip = d3.select(tooltipRef.value!);

  const wrapperWidth = container.parentElement?.clientWidth || container.clientWidth || 600;
  const contentWidth = isMobile.value
    ? Math.max(data.length * MIN_BAR_WIDTH, wrapperWidth)
    : wrapperWidth;

  const height = 320;
  const margin = { top: 20, right: 20, bottom: 90, left: 60 };
  const width = contentWidth;

  d3.select(container).selectAll("svg").remove();

  svg = d3.select(container).append("svg").attr("width", contentWidth).attr("height", height);

  /* ===== X SCALE ===== */
  const x = d3
    .scaleBand()
    .domain(normalizedData.map((d) => d.xKey))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  /* ===== Y SCALE ===== */
  const y = d3
    .scaleLinear()
    .domain([0, d3.max(normalizedData, (d) => d.visits) || 10])
    .nice()
    .range([height - margin.bottom, margin.top]);

  /* ===== GRID Y ===== */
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
    .attr("stroke", gridColor)
    .attr("stroke-opacity", 0.3);

  /* ===== BARS ===== */
  svg
    .selectAll("rect")
    .data(normalizedData)
    .join("rect")
    .attr("x", (d) => x(d.xKey)!)
    .attr("y", (d) => y(d.visits))
    .attr("width", x.bandwidth())
    .attr("height", (d) => y(0) - y(d.visits))
    .attr("fill", barColor)
    .style("cursor", "pointer")
    .on("mouseover", function (event, d) {
      d3.select(this).attr("fill", d3.color(barColor)!.darker(0.8).toString());
      tooltip.style("opacity", 1).html(formatTooltipContent(d));
    })
    .on("mousemove", function (event) {
      const containerEl = chartRef.value!;
      const tooltipEl = tooltipRef.value!;

      const [mouseX, mouseY] = d3.pointer(event, containerEl);

      const tooltipWidth = tooltipEl.offsetWidth;
      const tooltipHeight = tooltipEl.offsetHeight;
      const containerWidth = containerEl.clientWidth;

      const OFFSET = 12;

      let left = mouseX + OFFSET;
      if (left + tooltipWidth > containerWidth) {
        left = mouseX - tooltipWidth - OFFSET;
      }

      let top = mouseY - tooltipHeight / 2;
      if (top < 0) top = 0;

      tooltip.style("left", `${left}px`).style("top", `${top}px`);
    })
    .on("mouseout", function () {
      d3.select(this).attr("fill", barColor);
      tooltip.style("opacity", 0);
    });

  /* ===== VALUE LABELS INSIDE THE TOP OF EACH BAR ===== */
  svg
    .selectAll("text.bar-value")
    .data(normalizedData)
    .join("text")
    .attr("class", "bar-value")
    .attr("x", (d) => x(d.xKey)! + x.bandwidth() / 2)
    .attr("y", (d) => {
      const barHeight = y(0) - y(d.visits);
      // inside the bar near the top edge; tiny bars keep the label above them
      return barHeight >= 18 ? y(d.visits) + 13 : y(d.visits) - 6;
    })
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "middle")
    .style("font-size", "11px")
    .style("font-weight", "600")
    .style("fill", (d) => (y(0) - y(d.visits) >= 18 ? "#ffffff" : "#1c1c1e"))
    .style("pointer-events", "none")
    .text((d) => (d.visits > 0 ? d.visits : ""));

  /* ===== X AXIS ===== */
  const tickEvery = 5;

  const xAxis = d3
    .axisBottom(x)
    .tickFormat((key, i) => {
      if (i % tickEvery !== 0) return "";

      const item = normalizedData.find((d) => d.xKey === key);
      return item ? item.xLabel : "";
    })
    .tickSize(0)
    .tickPadding(10);

  const xAxisGroup = svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(xAxis);

  xAxisGroup
    .selectAll("text")
    .attr("transform", "rotate(-45)")
    .attr("text-anchor", "end")
    .attr("dx", "-0.6em")
    .attr("dy", "0.25em")
    .style("font-size", "10px");

  /* ===== ✅ ADD X AXIS LABEL ===== */
  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", height - margin.bottom + 68)
    .attr("text-anchor", "middle")
    .style("font-size", "12px")
    .style("fill", "#2B6893")
    .text(t("chart.weeksForYear"));

  /* ===== Y AXIS ===== */
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y).ticks(5));
};

/* ================== LIFECYCLE ================== */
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
    <!-- SCROLL WRAPPER -->
    <div class="chart-scroll-wrapper">
      <div
        ref="chartRef"
        class="chart-inner"
        style="height: 320px; position: relative"
      >
        <div
          ref="tooltipRef"
          class="chart-tooltip"
          style="opacity: 0"
        ></div>
      </div>
    </div>
  </div>
</template>
