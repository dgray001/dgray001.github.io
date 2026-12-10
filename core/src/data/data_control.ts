/** Format all json data should be in */
export declare interface JsonData<T> {
  header: string;
  headerlink?: string;
  subheader?: JsonDataSubheader;
  content: T[];
  content_empty?: JsonDataContent;
}

/** Format all json data should be in */
export declare interface JsonDataSubheader {
  title: string;
  titlelink?: string;
}

/** Format all json data should be in */
export declare interface JsonDataContent {
  title?: string;
  titlelink?: string;
  description?: string;
}

export async function fetchContent<T>(key: string, category?: string): Promise<T> {
  if (location.hostname.endsWith('.github.io')) {
    return fetchJson<T>(`${key}/${category ?? key}.json`);
  }
  try {
    const categoryParam = category ? `&category=${category}` : '';
    const response = await fetch(`${BASE_PATH}/server/content.php?key=${key}${categoryParam}`);
    return await response.json();
  } catch (e) {
    console.error(`Error fetching content: ${e}`);
    return {} as T;
  }
}

/** This function gets the most recent version of the input json data */
export async function fetchJson<T>(path: string): Promise<T> {
  try {
    const data_control_res = await fetch(
      `${BASE_PATH}/data/data_control.json?v=${Math.floor(Date.now() / 3000)}`
    );
    const data_control = await data_control_res.json();
    let timestamp = '';
    if (data_control[path]) {
      timestamp = data_control[path];
    } else if (!DEV) {
      data_control[path] = '';
      const post_response = await fetch(`${BASE_PATH}/server/data_control.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data_control),
      });
      const post_response_json = await post_response.json();
      if (!post_response_json || !post_response_json['success']) {
        throw new Error('Posting to data_control.php failed.');
      }
    }
    const json_response = await fetch(`${BASE_PATH}/data/${path}?v=${timestamp}`);
    return json_response.json();
  } catch (e) {
    console.error(`Error fetching json data: ${e}`);
    return {} as T;
  }
}
