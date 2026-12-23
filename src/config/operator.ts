// Who runs the published site. The Impressum and the privacy page show it.
// The publishing workflow stops while a field is empty (tools/check-operator.mjs).
export const operator = {
  name: '',
  /** One line for each entry: street and number, postcode and city, country. */
  address: [] as string[],
  email: '',
};
