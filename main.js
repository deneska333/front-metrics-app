document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('url');
    const methodSelect = document.getElementById('method');
    const headersTextarea = document.getElementById('headers');
    const bodyTextarea = document.getElementById('body');
    const testTypeSelect = document.getElementById('testType');
    const requestCountInput = document.getElementById('requestCount');

    const runBtn = document.getElementById('runBtn');
    const stopBtn = document.getElementById('stopBtn');
    const clearBtn = document.getElementById('clearBtn');
    
    const summaryDiv = document.getElementById('summary');
    const resultsLog = document.getElementById('results-log');

    runBtn.addEventListener('click', () => {
        const testConfig = {
            url: urlInput.value,
            method: methodSelect.value,
            headers: parseHeaders(headersTextarea.value),
            body: bodyTextarea.value,
            testType: testTypeSelect.value,
            requestCount: parseInt(requestCountInput.value, 10) || 1,
        };
        
        if (!testConfig.url) {
            alert('Пожалуйста, укажите URL.');
            return;
        }

        // Активируем кнопку остановки
        stopBtn.disabled = false;
        runBtn.disabled = true;
        summaryDiv.innerHTML = '<h4>Выполняется тест...</h4>';
        resultsLog.textContent = '';
        
        fetch('http://91.107.123.128:8080/api/test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testConfig) 
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(err => { throw new Error(err.error || `Ошибка сервера: ${response.status}`) });
            }
            return response.json();
        })
        .then(data => {
            displaySummary(data);
            displayLog(data.details);
        })
        .catch(error => {
            summaryDiv.innerHTML = '<h4 style="color: red;">Ошибка!</h4>';
            resultsLog.textContent = `Не удалось выполнить тест: ${error.message}`;
        })
        .finally(() => {
            runBtn.disabled = false;
            stopBtn.disabled = true;
        });
    });
    
    stopBtn.addEventListener('click', async () => {
        try {
            stopBtn.disabled = true;
            stopBtn.textContent = "Останавливается...";
            await fetch('http://91.107.123.128:8080/api/stop', { 
                method: 'POST' 
            });
            stopBtn.textContent = "Остановить";
        } catch (err) {
            console.error("Ошибка остановки:", err);
            stopBtn.disabled = false;
        }
    });
    
    clearBtn.addEventListener('click', () => {
        summaryDiv.textContent = 'Сводная статистика появится здесь...';
        resultsLog.textContent = 'Лог выполнения запросов...';
    });

    function parseHeaders(headersString) {
        const headers = {};
        if (!headersString) return headers;
        const lines = headersString.trim().split('\n');
        lines.forEach(line => {
            const parts = line.split(':');
            if (parts.length === 2) {
                headers[parts[0].trim()] = parts[1].trim();
            }
        });
        return headers;
    }

    function displaySummary(summary) {
        if (!summary || !summary.details || summary.details.length === 0) {
            summaryDiv.textContent = "Нет данных для отображения.";
            return;
        }

        const toMs = (ns) => (ns / 1000000).toFixed(2);
        
        const statusCodesText = Object.entries(summary.statusCodes)
            .map(([code, count]) => `Код ${code}: ${count} раз`)
            .join(', ');

        summaryDiv.innerHTML = `
            <strong>Общая статистика:</strong>
            <ul>
                <li>Общее время: <strong>${toMs(summary.totalTime)} мс</strong></li>
                <li>Всего запросов: <strong>${summary.details.length}</strong> (Успешно: ${summary.successfulRequests}, Ошибки: ${summary.failedRequests})</li>
                <li>Среднее время ответа: <strong>${toMs(summary.averageTime)} мс</strong></li>
                <li>Медиана времени ответа: <strong>${toMs(summary.medianTime)} мс</strong></li>
                <li>Мин / Макс время: <strong>${toMs(summary.minTime)} мс</strong> / <strong>${toMs(summary.maxTime)} мс</strong></li>
                <li>Статус-коды: ${statusCodesText}</li>
            </ul>
        `;
    }

    function displayLog(details) {
        if (!details || details.length === 0) {
            resultsLog.textContent = "Нет детальной информации.";
            return;
        }

        const logEntries = details.map((res, index) => {
            const status = res.error ? `ОШИБКА: ${res.error}` : `Статус: ${res.statusCode}`;
            const duration = (res.duration / 1000000).toFixed(2);
            return `Запрос ${index + 1}: ${status}, Время: ${duration} мс`;
        });

        resultsLog.textContent = logEntries.join('\n');
    }
});