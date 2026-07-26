export const ATTIO_API_BASE = 'https://api.attio.com/v2';

export interface AttioClient {
	id: string;
	emailAddresses: { emailAddress: string }[];
	name: { firstName?: string; lastName?: string }[];
	company?: string;
	createdAt: string;
	updatedAt: string;
}

export interface AttioPaginated<T> {
	data: T[];
	next: string | null;
}

export class AttioClient {
	private apiKey: string;

	constructor(apiKey: string) {
		this.apiKey = apiKey;
	}

	async listRecords(collectionSlug: string, cursor?: string): Promise<AttioPaginated<any>> {
		const url = new URL(`${ATTIO_API_BASE}/collections/${collectionSlug}/records`);
		if (cursor) url.searchParams.set('cursor', cursor);

		const response = await fetch(url.toString(), {
			headers: {
				Authorization: `Bearer ${this.apiKey}`,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Attio API error: ${response.status} - ${error}`);
		}

		return response.json();
	}

	async createRecord(collectionSlug: string, attributes: Record<string, any>): Promise<{ id: string }> {
		const response = await fetch(`${ATTIO_API_BASE}/collections/${collectionSlug}/records`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${this.apiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ attributes }),
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Attio API error: ${response.status} - ${error}`);
		}

		const data = await response.json();
		return { id: data.data.record.id };
	}

	async updateRecord(collectionSlug: string, recordId: string, attributes: Record<string, any>): Promise<void> {
		const response = await fetch(`${ATTIO_API_BASE}/collections/${collectionSlug}/records/${recordId}`, {
			method: 'PATCH',
			headers: {
				Authorization: `Bearer ${this.apiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ attributes }),
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Attio API error: ${response.status} - ${error}`);
		}
	}

	async deleteRecord(collectionSlug: string, recordId: string): Promise<void> {
		const response = await fetch(`${ATTIO_API_BASE}/collections/${collectionSlug}/records/${recordId}`, {
			method: 'DELETE',
			headers: {
				Authorization: `Bearer ${this.apiKey}`,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const error = await response.text();
			throw new Error(`Attio API error: ${response.status} - ${error}`);
		}
	}
}
