const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const generateEnrollCitizenData = () => ({
    photoPath:            'test-data/assets/lux.jpg',
    firstName:            `Automation${uid()}`,
    lastName:             `Citizen${uid()}`,
    gender:               'FEMALE' as const,
    phone:                Math.floor(10000000 + Math.random() * 89999999).toString(),
    email:                `user${uid()}@yopmail.com`,
    originProvince:       'Kinshasa',
    originProvinceSearch: 'kin',
    originCity:           'KINSHASA',
    originCommune:        'BANDALUNGWA',
    currentAddress:        `${Math.floor(Math.random() * 999) + 1}`,
    currentProvince:       'Bas-Uele',
    currentProvinceSearch: 'bas',
    currentCity:           'AKETI',
    docType:              'Passport',
    docPath:              'test-data/assets/lux.jpg',
});

export const invalidEnrollData = {
    phone:    { invalidFormat: 'abcde@@' },
    email:    { invalidFormat: 'notanemail' },
    wrongOtp: '999999',
};
