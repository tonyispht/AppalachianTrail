// What field.js needs to know about this trail (this file is different in each of the four games).
// noro: first and last month of the busy season (0 = January); roof: may you sleep under a roof here, or in your own tent?; dew: chance of a soaked tent in the morning
export const LOCAL = { noro: [2, 5], places: 'shelters', post: 'the post', roof: () => true, dew: 0.6 };
