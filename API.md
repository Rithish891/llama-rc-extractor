# API Documentation

## Base URL

```
http://localhost:3000
```

## Endpoints

### 1. Health Check

**GET** `/health`

Check if the API service is running.

**Response:**

```json
{
  "status": "OK",
  "message": "RC Data Extractor API is running",
  "timestamp": "2025-08-21T10:30:00.000Z",
  "environment": "development"
}
```

### 2. Extract RC Data

**POST** `/extract-rc`

Extract structured data from Registration Certificate images.

**Request:**

- Content-Type: `multipart/form-data`
- Body:
  - `front`: Image file (front side of RC)
  - `back`: Image file (back side of RC)

**Supported file formats:** JPEG, PNG, WebP
**Max file size:** 10MB per file

**Response:**

**Success (200):**

```json
{
  "success": true,
  "data": {
    "registrationNumber": "MH01AB1234",
    "ownerName": "John Doe",
    "vehicleClass": "Motor Car",
    "fuelType": "Petrol",
    "engineNumber": "ENG123456",
    "chassisNumber": "CHS789012",
    "manufacturingDate": "2020-01-15",
    "registrationDate": "2020-02-01",
    "validUpto": "2035-01-31",
    "address": "123 Main Street, Mumbai, Maharashtra",
    "vehicleMake": "Maruti Suzuki",
    "vehicleModel": "Swift",
    "color": "White"
  },
  "extractionConfidence": 0.85,
  "processingTime": 3245
}
```

**Error (400/500):**

```json
{
  "success": false,
  "error": "Error description",
  "processingTime": 1230
}
```

## Error Codes

| Code | Description                                          |
| ---- | ---------------------------------------------------- |
| 400  | Bad Request - Missing files, invalid file type, etc. |
| 404  | Not Found - Endpoint doesn't exist                   |
| 500  | Internal Server Error - Processing failed            |

## Usage Examples

### Using cURL

```bash
curl -X POST http://localhost:3000/extract-rc \
  -F "front=@/path/to/rc-front.jpg" \
  -F "back=@/path/to/rc-back.jpg"
```

### Using JavaScript (fetch)

```javascript
const formData = new FormData();
formData.append("front", frontImageFile);
formData.append("back", backImageFile);

fetch("http://localhost:3000/extract-rc", {
  method: "POST",
  body: formData,
})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error("Error:", error));
```

### Using Python (requests)

```python
import requests

files = {
    'front': open('rc-front.jpg', 'rb'),
    'back': open('rc-back.jpg', 'rb')
}

response = requests.post('http://localhost:3000/extract-rc', files=files)
data = response.json()
print(data)
```

## Rate Limiting

Currently no rate limiting is implemented. For production use, consider implementing rate limiting based on your requirements.

## Authentication

Currently no authentication is required. For production use, consider implementing API key authentication or OAuth.
