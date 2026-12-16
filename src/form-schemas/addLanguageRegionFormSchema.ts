export const createFormSchema = () => ({
    name: 'languageRegions.addTitle',
    initData: () => ({
        'disabled': false
    }),
    fields: [
        {
            label: 'languageRegions.labelParent',
            name: 'parent_id',
            rules: [],
            type: 'LanguageRegionSelectInput'
        },
        {
            label: 'languageRegions.labelName',
            name: 'name',
            rules: ['required'],
            type: 'TextInput'
        }
    ]
})