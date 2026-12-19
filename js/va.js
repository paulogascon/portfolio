/* Virtual assistant page: works out a client's 9 AM to 5 PM in Bacolod time.
   The HTML already holds the winter hours, so the table still reads without this. */
(function () {
    'use strict';

    function offset(tz, date) {
        var local = new Date(date.toLocaleString('en-US', { timeZone: tz }));
        var utc = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
        return Math.round((local - utc) / 60000);
    }
    function label(minutes) {
        var m = ((minutes % 1440) + 1440) % 1440;
        var h = Math.floor(m / 60);
        return (h % 12 || 12) + (m % 60 ? ':' + ('0' + m % 60).slice(-2) : '') + (h < 12 ? ' AM' : ' PM');
    }

    var now = new Date();
    Array.prototype.forEach.call(document.querySelectorAll('[data-shift]'), function (cell) {
        try {
            var diff = offset('Asia/Manila', now) - offset(cell.getAttribute('data-shift'), now);
            cell.textContent = label(9 * 60 + diff) + ' to ' + label(17 * 60 + diff);
        } catch (e) { /* keep the winter hours */ }
    });
})();
