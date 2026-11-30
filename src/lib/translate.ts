export type Dictionary = Record<string, string>;
export type Values = Record<string, string | number>;
export type Translate = (source: string, italian?: string, values?: Values) => string;

export function translator(dictionary: Dictionary, italian = false): Translate {
  return (source, equivalent, values) => {
    const message = italian ? equivalent ?? dictionary[source] ?? source : dictionary[source] ?? source;
    return values ? message.replace(/\{(\w+)\}/g, (token, name) => Object.hasOwn(values, name) ? String(values[name]) : token) : message;
  };
}

type Copy = string | readonly Copy[] | { readonly [key: string]: Copy };

export function translateCopy<T extends Copy>(t: Translate, en: T, it?: Copy): T {
  if (typeof en === 'string') return t(en, typeof it === 'string' ? it : undefined) as T;
  if (Array.isArray(en)) return en.map((value, index) => translateCopy(t, value, Array.isArray(it) ? it[index] : undefined)) as unknown as T;
  const translations = it as Record<string, Copy> | undefined;
  return Object.fromEntries(Object.entries(en).map(([key, value]) => [key, translateCopy(t, value, translations?.[key])])) as T;
}

export function wealthClaim(t: Translate, group: string, percent: string) {
  return t(
    "The {group} hold as much net wealth as the poorest {percent} of adults combined.",
    "Il {group} ha la stessa ricchezza del {percent} degli adulti più poveri, insieme.",
    { group, percent },
  );
}
