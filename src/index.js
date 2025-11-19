export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'GET' && path === '/') {
      try {
        const devices = await getRevokedDevices(env);
        return renderList(devices);
      } catch (e) {
        return new Response(`Error: ${e.message}`, { status: 500 });
      }
    } else if (request.method === 'POST' && path.startsWith('/delete/')) {
      try {
        const id = path.slice('/delete/'.length);
        await deleteDevice(id, env);
        return Response.redirect(url.origin + '/', 303);
      } catch (e) {
        return new Response(`Error: ${e.message}`, { status: 500 });
      }
    } else {
      return new Response('Not Found', { status: 404 });
    }
  }
};

async function getRevokedDevices(env) {
  const accountId = env.ACCOUNT_ID;
  const apiToken = env.API_TOKEN;
  const userId = env.USER_ID;

  let devices = [];
  let cursor = '';

  do {
    const params = new URLSearchParams({
      per_page: '100',
      status: 'revoked',
      user_id: userId,
      include: 'total_count,policy'  // Matches your dashboard example
    });
    if (cursor) params.set('cursor', cursor);

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/devices/registrations?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiToken}`
        }
      }
    );

    const data = await response.json();
    if (!data.success) {
      throw new Error(`API error: ${JSON.stringify(data.errors)}`);
    }

    devices = devices.concat(data.result);
    cursor = data.result_info.cursor || '';
  } while (cursor);

  return devices;
}

function renderList(devices) {
  let html = `
    <html>
      <body>
        <h1>Revoked Devices</h1>
        ${devices.length === 0 ? '<p>No revoked devices found.</p>' : ''}
        <table border="1">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email address</th>
              <th>Device profile</th>
              <th>Client version</th>
              <th>Status</th>
              <th>Last seen</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
  `;
  for (const device of devices) {
    html += `
            <tr>
              <td>${device.name || 'Unnamed'}</td>
              <td>${device.user?.email || 'Unknown'}</td>
              <td>${device.model || device.device_type || 'Unknown'}</td>
              <td>${device.version || 'Unknown'}</td>
              <td>${device.status || 'Revoked'}</td>
              <td>${device.last_seen || device.revoked_at || 'Unknown'}</td>
              <td>
                <form method="POST" action="/delete/${device.id}" style="display:inline;">
                  <button type="submit">Delete</button>
                </form>
              </td>
            </tr>
    `;
  }
  html += `
          </tbody>
        </table>
      </body>
    </html>
  `;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html' }
  });
}

async function deleteDevice(id, env) {
  const accountId = env.ACCOUNT_ID;
  const apiToken = env.API_TOKEN;

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/devices/registrations/${id}`,
    {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiToken}`
      }
    }
  );

  const data = await response.json();
  if (!data.success) {
    throw new Error(`Delete failed: ${JSON.stringify(data.errors)}`);
  }
}