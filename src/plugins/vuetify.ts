import { type ThemeDefinition, createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";
import { icons } from "./mdi-icon"; // Import icons from separate file
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";

export const PrimaryColor = "#1677ff";
export const PrimaryDarkColor = "#0958d9";
export const PrimaryLightColor = "#e6f4ff";
export const PrimaryLightColorForDark = "#111a2c";

const light: ThemeDefinition = {
  dark: false,
  variables: {
    "border-color": "#f0f0f0",
    "carousel-control-size": 10,
    gradient:
      "linear-gradient(250.38deg, rgba(var(--v-theme-primary), var(--v-shadow-opacity)) 2.39%, rgba(var(--v-theme-primary), var(--v-half-opacity)) 34.42%, rgb(var(--v-theme-primary)) 60.95%, rgba(var(--v-theme-darkprimary), var(--v-medium-opacity)) 84.83%, rgb(var(--v-theme-darkprimary)) 104.37%)",
    gradientRtl:
      "linear-gradient(250.38deg, rgb(var(--v-theme-darkprimary)) 2.39%, rgba(var(--v-theme-darkprimary), var(--v-medium-opacity)) 34.42%, rgb(var(--v-theme-primary)) 60.95%, rgba(var(--v-theme-primary), var(--v-half-opacity)) 84.83%, rgba(var(--v-theme-primary), var(--v-shadow-opacity)) 104.37%)",
    gradient2:
      "linear-gradient(to right, rgb(var(--v-theme-darkprimary)), rgb(var(--v-theme-primary)))",
    "card-shadow": "0px 1px 2px rgba(16, 24, 40, 0.05), 0px 1px 3px rgba(16, 24, 40, 0.04)",
    "medium-emphasis-opacity": 0.68,
    "gradient-opacity": 0.2,
    "medium-opacity": 0.85,
    "chart-opacity": 0.6,
    "half-opacity": 0.5,
    "high-opacity": 1,
    "shadow-opacity": 0.08,
  },
  colors: {
    primary: "#3E76C8", // '#2478CE',
    secondary: "#8c8c8c",
    info: "#13c2c2",
    success: "#52c41a",
    accent: "#FFAB91",
    warning: "#F9A825", // vàng đậm hơn '#faad14',

    error: "#B5282E",
    lightprimary: PrimaryLightColor,
    lightsecondary: "#f5f5f5",
    lightsuccess: "#EAFCD4",
    lighterror: "#FFE7D3",
    lightwarning: "#FFF6D0",
    darkText: "#1f2937",
    lightText: "#667085",
    darkprimary: PrimaryDarkColor,
    darksecondary: "#7a7878",
    borderLight: "#e2e7ee",
    inputBorder: "#a1a1a5",
    // Light gray fill used by every form input (matches the mobile app design).
    inputBg: "#f8f8f8",
    containerBg: "#f2f4f7",
    background: "#f2f4f7",
    surface: "#fff",
    "on-surface": "#1f2937",
    "on-background": "#1f2937",
    "on-surface-variant": "#fff",
    "surface-light": "#fff",
    facebook: "#4267b2",
    twitter: "#1da1f2",
    linkedin: "#0e76a8",
    gray100: "#f5f5f5",
    primary200: "#a1d2ff",
    secondary200: "#eeeeee",

    chartAttendance: "#B5282E",
    chartCellGroup: "#FFA500",
    chartPrayerMeeting: "#64635B",
    chartLiwClass: "#337DB9",

    chartCurrentYear: "#B5282E",
    chartLastYear: "#337DB9",
    chartYearBeforeLast: "#64635B",

    chartGiving: "#96639B",
    chartMfp: "#C5893E",

    chartVisit: "#3E76C8",
  },
};

const dark: ThemeDefinition = {
  dark: true,
  variables: {
    "border-color": "#595959",
    gradient:
      "linear-gradient(250.38deg, rgba(var(--v-theme-primary), var(--v-shadow-opacity)) 2.39%, rgba(var(--v-theme-primary), var(--v-half-opacity)) 34.42%, rgb(var(--v-theme-darkprimary)) 60.95%, rgba(var(--v-theme-darkprimary), var(--v-medium-opacity)) 84.83%, rgb(var(--v-theme-darkprimary)) 104.37%)",
    gradientRtl:
      "linear-gradient(250.38deg, rgb(var(--v-theme-darkprimary)) 2.39%, rgba(var(--v-theme-darkprimary), var(--v-medium-opacity)) 34.42%, rgb(var(--v-theme-darkprimary)) 60.95%, rgba(var(--v-theme-primary), var(--v-half-opacity)) 84.83%, rgba(var(--v-theme-primary), var(--v-shadow-opacity)) 104.37%)",
    "card-shadow":
      "0px 1px 1px rgba(0, 0, 0, 0.14), 0px 2px 1px rgba(0, 0, 0, 0.12), 0px 1px 3px rgba(0, 0, 0, 0.20)",
  },
  colors: {
    primary: PrimaryColor,
    secondary: "#d9d9d9",
    info: "#13a8a8",
    success: "#49aa19",
    accent: "#fc4b6c",
    warning: "#d89614",
    error: "#B5282E",
    lightprimary: PrimaryLightColorForDark,
    lightsecondary: "#343131",
    lightsuccess: "#162312",
    lighterror: "#2a1215",
    lightwarning: "#2b2111",
    darkprimary: PrimaryDarkColor,
    darksecondary: "#8c8c8c",
    darkText: "#e0e0e0",
    lightText: "#7d7d7d",
    borderLight: "#292929",
    inputBorder: "#595959",
    // Form input fill for dark mode: one step lighter than the dark surface.
    inputBg: "#262626",
    containerBg: "#121212",
    surface: "#1e1e1e",
    background: "#1e1e1e",
    "on-surface-variant": "#1e1e1e",
    "surface-light": "#1e1e1e",
    facebook: "#4267b2",
    twitter: "#1da1f2",
    linkedin: "#0e76a8",
    gray100: "#141414",
    primary200: "#8dc5f8",
    secondary200: "#bdbdbd",

    chartVisit: "#5B9BD5",
  },
};

export default createVuetify({
  components,
  directives,
  icons: {
    defaultSet: "mdi",
    aliases: {
      ...aliases,
      ...icons,
    },
    sets: {
      mdi,
    },
  },
  theme: {
    defaultTheme: "light",
    themes: {
      light,
      dark,
    },
  },
  defaults: {
    VBtn: {},
    VCard: {
      rounded: "md",
    },
    VTextField: {
      rounded: "lg",
    },
    VTooltip: {
      // set v-tooltip default location to top
      location: "top",
    },
  },
});
