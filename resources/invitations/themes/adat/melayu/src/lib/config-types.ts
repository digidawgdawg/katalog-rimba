import type { InvitationConfig as BaseConfig } from "../../../../minimalist/minimalis-burgundy/src/lib/config-types";
export type { Locale, Mode, ResponseData, Person, Event } from "../../../../minimalist/minimalis-burgundy/src/lib/config-types";
export type InvitationConfig = Omit<BaseConfig, "templateId"> & { templateId: "melayu" };
