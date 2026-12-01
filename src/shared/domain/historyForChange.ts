/** A percentage change is only a fact once there are two full months behind it. A count of months that
 * includes the month in progress therefore needs to be 3 or more. With less, "up 371%" is noise and the
 * screens show "First month" instead. */
export const MIN_MONTHS_FOR_CHANGE = 3;
export const hasHistoryForChange = (monthsOfData: number) => monthsOfData >= MIN_MONTHS_FOR_CHANGE;
