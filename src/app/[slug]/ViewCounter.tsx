"use client";
import { useEffect } from "react";
import { incrementPageViewCount } from "@/lib/api";

export function ViewCounter({ pageId }: { pageId: string }) {
  useEffect(() => {
    incrementPageViewCount(pageId).catch(() => {});
  }, [pageId]);
  return null;
}
