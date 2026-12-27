export const toman = (rial: number) => new Intl.NumberFormat("fa-IR").format(Math.round(rial / 10)) + " تومان";
export const faDate = (value?: string) => value ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "long"
}).format(new Date(value)) : "";
