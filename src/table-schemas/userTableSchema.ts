export default {
  headers: [
    { key: 'id', title: 'id', sortable: true },
    { key: 'avatar', title: 'pic', sortable: false },
    { key: 'name', title: 'user.labelName', sortable: true },
    { key: 'title', title: 'user.churchRole', sortable: false, width: '132px' },
    { key: 'pastor_of', title: 'user.church', sortable: true, width: '300px' },
    { key: 'country_name', title: 'user.labelCountry', sortable: true },
    // { key: 'city_name', title: 'user.labelCity', sortable: true },
    { key: 'role_name', title: 'user.omrRole', sortable: true },
    { key: 'mobile_phone', title: 'user.labelMobilePhone', sortable: false},
    { key: 'email', title: 'user.labelEmailAddress', sortable: false },
    { key: 'actions', title: '', sortable: false },
  ],
  searches: [
    { name: 'name', label: 'searchByName', type: 'TextInput' },
  ]
}
