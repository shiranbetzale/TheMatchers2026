export const groupBy = (array: any[], key: string) => {
  const groups = new Map<string, {title: any; data: any[]}>();

  array.forEach(item => {
    const collapseTitle = item[key];
    const groupKey = String(collapseTitle);
    const {...rest} = item;
    const existingGroup = groups.get(groupKey);

    if (existingGroup) {
      existingGroup.data.push(rest);
    } else {
      groups.set(groupKey, {
        title: collapseTitle,
        data: [rest],
      });
    }
  });

  return Array.from(groups.values());
};
