import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";

const locationSchema = z.object({
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  country: z.string().optional(),
});

const geocodingResponseSchema = z.object({
  results: z.array(locationSchema).optional(),
});

const weatherMeasurementsSchema = z.object({
  temperature_2m: z.number().describe("Air temperature at 2 m in °C."),
  relative_humidity_2m: z
    .number()
    .describe("Relative humidity at 2 m in percent."),
  apparent_temperature: z.number().describe("Feels-like temperature in °C."),
  precipitation_probability: z
    .number()
    .describe("Precipitation probability in percent."),
  weather_code: z.number().describe("WMO weather condition code."),
});

const forecastResponseSchema = z.object({
  timezone: z.string(),
  current: weatherMeasurementsSchema.extend({
    time: z.string().describe("Local time in the returned time zone."),
  }),
});

const cityWeatherSchema = locationSchema.extend(forecastResponseSchema.shape);

// Create MCP server factory

function createServer() {
  // Create MCP server

  const server = new McpServer({
    name: "Weather MCP Server",
    version: "1.0.0",
  });

  // Create a tool

  server.registerTool(
    "get-city-weather",
    {
      description:
        "Get a city's current temperature, relative humidity, apparent temperature, precipitation probability, and WMO weather code from Open-Meteo.",
      inputSchema: z.object({
        city: z
          .string()
          .trim()
          .min(2)
          .describe("A city name, such as Paris or Paris, France."),
      }),
      outputSchema: cityWeatherSchema,
    },
    async ({ city }) => {
      const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
      url.searchParams.set("name", city);
      url.searchParams.set("count", "1");

      const response = await fetch(url, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        throw new Error(
          `Open-Meteo geocoding returned HTTP ${response.status}.`,
        );
      }

      const { results } = geocodingResponseSchema.parse(await response.json());
      const location = results?.[0];
      if (!location) {
        throw new Error(`No location found for "${city}".`);
      }

      const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
      forecastUrl.searchParams.set("latitude", String(location.latitude));
      forecastUrl.searchParams.set("longitude", String(location.longitude));
      forecastUrl.searchParams.set("timezone", "auto");
      forecastUrl.searchParams.set("temperature_unit", "celsius");
      forecastUrl.searchParams.set(
        "current",
        weatherMeasurementsSchema.keyof().options.join(","),
      );

      const forecastResponse = await fetch(forecastUrl, {
        signal: AbortSignal.timeout(10_000),
      });
      if (!forecastResponse.ok) {
        throw new Error(
          `Open-Meteo forecast returned HTTP ${forecastResponse.status}.`,
        );
      }

      const forecast = forecastResponseSchema.parse(
        await forecastResponse.json(),
      );
      const weather = { ...location, ...forecast };

      return {
        content: [{ type: "text", text: JSON.stringify(weather, null, 2) }],
        structuredContent: weather,
      };
    },
  );

  return server;
}

serveStdio(createServer, {
  onerror: (error) => console.error("Weather MCP Server error:", error),
});
