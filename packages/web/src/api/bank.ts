// Mock word bank for development only; the real quiz is built on the server from the database.
export type Entry = { w: string; pos: "v" | "adj" | "n"; def: string; syn: string };

export const BANK: Entry[] = [
  { w: "alleviate", pos: "v", def: "to make something less harmful, serious or painful", syn: "relieve" },
  { w: "exacerbate", pos: "v", def: "to make a bad situation or feeling worse", syn: "aggravate" },
  { w: "mitigate", pos: "v", def: "to make the effects of something less severe", syn: "lessen" },
  { w: "hinder", pos: "v", def: "to make it difficult for something to happen", syn: "impede" },
  { w: "scrutinise", pos: "v", def: "to examine something very carefully", syn: "inspect" },
  { w: "undermine", pos: "v", def: "to weaken something gradually", syn: "erode" },
  { w: "advocate", pos: "v", def: "to publicly support an idea or plan", syn: "champion" },
  { w: "curtail", pos: "v", def: "to reduce or limit something", syn: "restrict" },
  { w: "foster", pos: "v", def: "to encourage something to develop", syn: "nurture" },
  { w: "underscore", pos: "v", def: "to show that something is important", syn: "highlight" },
  { w: "obscure", pos: "v", def: "to make something hard to see or understand", syn: "conceal" },
  { w: "adhere", pos: "v", def: "to follow a rule or stick firmly to something", syn: "comply" },
  { w: "ephemeral", pos: "adj", def: "lasting for a very short time", syn: "fleeting" },
  { w: "meticulous", pos: "adj", def: "very careful about every detail", syn: "thorough" },
  { w: "ubiquitous", pos: "adj", def: "seeming to be everywhere at once", syn: "widespread" },
  { w: "ambiguous", pos: "adj", def: "having more than one possible meaning", syn: "unclear" },
  { w: "pragmatic", pos: "adj", def: "dealing with things in a practical way", syn: "practical" },
  { w: "reluctant", pos: "adj", def: "not willing to do something", syn: "unwilling" },
  { w: "obsolete", pos: "adj", def: "no longer used because something newer exists", syn: "outdated" },
  { w: "candid", pos: "adj", def: "honest and direct, even when it is uncomfortable", syn: "frank" },
  { w: "dilemma", pos: "n", def: "a situation with two difficult choices", syn: "quandary" },
  { w: "consensus", pos: "n", def: "general agreement among a group", syn: "accord" },
  { w: "nuance", pos: "n", def: "a very small difference in meaning or tone", syn: "subtlety" },
  { w: "paradox", pos: "n", def: "a statement that seems to contradict itself", syn: "contradiction" },
];

// Ukrainian translation per word (mock).
export const UK: Record<string, string> = {
  alleviate: "полегшувати", exacerbate: "загострювати", mitigate: "пом’якшувати", hinder: "заважати",
  scrutinise: "ретельно перевіряти", undermine: "підривати", advocate: "обстоювати", curtail: "скорочувати",
  foster: "сприяти", underscore: "підкреслювати", obscure: "затемнювати", adhere: "дотримуватися",
  ephemeral: "скороминущий", meticulous: "прискіпливий", ubiquitous: "всюдисущий", ambiguous: "неоднозначний",
  pragmatic: "прагматичний", reluctant: "неохочий", obsolete: "застарілий", candid: "щирий",
  dilemma: "дилема", consensus: "консенсус", nuance: "нюанс", paradox: "парадокс",
};
