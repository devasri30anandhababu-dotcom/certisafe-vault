/**
 * Switch USE_MOCK to false once the Spring Boot API is running.
 * Each service file keeps its mock (localStorage) implementation next to the
 * REST call it will be replaced with, so pages and components never change.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK_API ?? 'true') === 'true';
export const MOCK_DELAY = 350;
