import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";
import type { Me } from "../types";

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api.get<Me>("/users/me"), retry: false });
