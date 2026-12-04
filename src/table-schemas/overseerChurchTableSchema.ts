export default {
  headers: [
    { key: "id", title: "id", sortable: true, filterable: true },
    { key: "name", title: "church.labelName" },
    { key: "data_entry_status", title: "church.reportingStatus" },
  ],
  searches: [{ name: "search", label: "searchByName", type: "TextInput" }],
};
