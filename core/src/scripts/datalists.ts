interface MappingData {
  value: string;
  text: string;
}

/** Parses input mapping or returns specific mapping if a keyword */
export async function specificMapping(options_text: string): Promise<MappingData[]> {
  try {
    const json_data = JSON.parse(options_text);
    if (Array.isArray(json_data)) {
      return json_data.map((v) => {
        if (typeof v !== 'object') {
          return {
            value: `${v}`,
            text: `${v}`,
          };
        }
        return v as MappingData;
      });
    }
  } catch {
    // options_text isn't JSON, fall through to keyword lookup below
  }
  switch (options_text) {
    case 'countries':
      return await countriesList();
    case 'prefixes':
      return ['', 'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.', 'Rev.'].map((v) => {
        return { value: v, text: v };
      });
    default:
      console.error(`DwgSelect options keyword ${options_text} not found.`);
      return [];
  }
}

interface CountryData {
  alpha3: string;
  name: string;
}

/** Returns mapping of countries and 3-letter codes for use in options */
export async function countriesList(): Promise<MappingData[]> {
  const response = await fetch(`${BASE_PATH}/static/countries.json`);
  const country_data = (await response.json()) as CountryData[];
  const country_array: MappingData[] = [];
  for (const country of country_data) {
    country_array.push({
      value: country.alpha3,
      text: country.name,
    });
  }
  return country_array;
}

/** Returns string value of default option */
export function defaultMapping(options_text: string): string | undefined {
  try {
    const json_data = JSON.parse(options_text);
    if (Array.isArray(json_data)) {
      return undefined;
    }
  } catch {
    // options_text isn't JSON, fall through to keyword lookup below
  }
  switch (options_text) {
    case 'countries':
      return 'United States';
    case 'prefixes':
      return '';
    default:
      console.error(`DwgSelect options keyword ${options_text} not found.`);
      return undefined;
  }
}
