"use client";
import { useContext } from "react";
import { SlideScrollContext } from "../../../../../../_shared/components/SlideshowEngine";
export const ScrollContext = SlideScrollContext;
export function useScrollContainer() { return useContext(ScrollContext); }
