using SocketIOClient;
using System.Text.Json.Serialization;

namespace Deskqly.Agent.Core;

public class SocketAgentWorker(ILogger<SocketAgentWorker> logger) : BackgroundService
{
    private SocketIOClient.SocketIO _client = null!;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _client = new SocketIOClient.SocketIO(new Uri("http://localhost:3000"), new SocketIOOptions
        {
            Auth = new { token = "TOKEN" },
            Reconnection = true
        });

        _client.OnConnected += (sender, e) => logger.LogInformation("Connected");
        _client.OnDisconnected += (sender, e) => logger.LogWarning("disconnected: {reason}", e);
        
        _client.On("user_prompt", async response =>
        {
            try
            {
                var data = response.GetValue<PromptDto>(0);
                logger.LogInformation("Получен текст с сервера: {text}", data.Text);

                string result = $"ПК получил команду: {data.Text}";
                
                await response.SendAckDataAsync([new
                {
                    status = "ok",
                    output = result
                }]);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error in processing");
            }
        });

        await _client.ConnectAsync(stoppingToken);
        
        await Task.Delay(Timeout.Infinite, stoppingToken);
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        if (_client is not null) await _client.DisconnectAsync();
        await base.StopAsync(cancellationToken);
    }
}

public record PromptDto([property: JsonPropertyName("text")] string Text);