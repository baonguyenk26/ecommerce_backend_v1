/**
 * Parse user agent string to extract device, browser, and OS information
 * @param {string} userAgent - User agent string
 * @returns {Object} - Parsed device info
 */
export const parseUserAgent = (userAgent) => {
    if (!userAgent) {
        return {
            device: 'Unknown',
            browser: 'Unknown',
            browserVersion: 'Unknown',
            os: 'Unknown',
            osVersion: 'Unknown',
            isBot: false,
            isMobile: false,
            isTablet: false,
            isDesktop: false,
        };
    }

    const ua = userAgent.toLowerCase();

    // Detect device type
    const isMobile = /mobile|android|iphone|ipod|blackberry|windows phone/i.test(ua);
    const isTablet = /tablet|ipad/i.test(ua);
    const isDesktop = !isMobile && !isTablet;

    // Detect bots
    const isBot = /bot|crawler|spider|scraper|wget|curl|python-requests|postman|insomnia/i.test(ua);

    // Detect device
    let device = 'Unknown';
    if (isBot) {
        device = 'Bot';
    } else if (isMobile) {
        if (/iphone/i.test(ua)) device = 'iPhone';
        else if (/android/i.test(ua)) device = 'Android Phone';
        else if (/windows phone/i.test(ua)) device = 'Windows Phone';
        else if (/blackberry/i.test(ua)) device = 'BlackBerry';
        else device = 'Mobile';
    } else if (isTablet) {
        if (/ipad/i.test(ua)) device = 'iPad';
        else if (/android/i.test(ua)) device = 'Android Tablet';
        else device = 'Tablet';
    } else {
        device = 'Desktop';
    }

    // Detect browser
    let browser = 'Unknown';
    let browserVersion = 'Unknown';

    if (/edg\//i.test(ua)) {
        browser = 'Edge';
        const match = ua.match(/edg\/(\d+\.\d+)/i);
        browserVersion = match ? match[1] : 'Unknown';
    } else if (/chrome|crios/i.test(ua)) {
        browser = 'Chrome';
        const match = ua.match(/chrome\/(\d+\.\d+)|crios\/(\d+\.\d+)/i);
        browserVersion = match ? (match[1] || match[2]) : 'Unknown';
    } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
        browser = 'Safari';
        const match = ua.match(/version\/(\d+\.\d+)/i);
        browserVersion = match ? match[1] : 'Unknown';
    } else if (/firefox|fxios/i.test(ua)) {
        browser = 'Firefox';
        const match = ua.match(/firefox\/(\d+\.\d+)|fxios\/(\d+\.\d+)/i);
        browserVersion = match ? (match[1] || match[2]) : 'Unknown';
    } else if (/opera|opr\//i.test(ua)) {
        browser = 'Opera';
        const match = ua.match(/opr\/(\d+\.\d+)|opera\/(\d+\.\d+)/i);
        browserVersion = match ? (match[1] || match[2]) : 'Unknown';
    } else if (/msie|trident/i.test(ua)) {
        browser = 'Internet Explorer';
        const match = ua.match(/msie (\d+\.\d+)|rv:(\d+\.\d+)/i);
        browserVersion = match ? (match[1] || match[2]) : 'Unknown';
    } else if (isBot) {
        if (/googlebot/i.test(ua)) browser = 'Googlebot';
        else if (/bingbot/i.test(ua)) browser = 'Bingbot';
        else if (/python-requests/i.test(ua)) browser = 'Python Requests';
        else if (/curl/i.test(ua)) browser = 'cURL';
        else if (/postman/i.test(ua)) browser = 'Postman';
        else if (/insomnia/i.test(ua)) browser = 'Insomnia';
        else browser = 'Bot';
    }

    // Detect OS
    let os = 'Unknown';
    let osVersion = 'Unknown';

    if (/windows nt 10/i.test(ua)) {
        os = 'Windows';
        osVersion = '10';
    } else if (/windows nt 6.3/i.test(ua)) {
        os = 'Windows';
        osVersion = '8.1';
    } else if (/windows nt 6.2/i.test(ua)) {
        os = 'Windows';
        osVersion = '8';
    } else if (/windows nt 6.1/i.test(ua)) {
        os = 'Windows';
        osVersion = '7';
    } else if (/windows/i.test(ua)) {
        os = 'Windows';
    } else if (/iphone os (\d+_\d+)/i.test(ua)) {
        os = 'iOS';
        const match = ua.match(/iphone os (\d+_\d+)/i);
        osVersion = match ? match[1].replace('_', '.') : 'Unknown';
    } else if (/ipad.*os (\d+_\d+)/i.test(ua)) {
        os = 'iPadOS';
        const match = ua.match(/os (\d+_\d+)/i);
        osVersion = match ? match[1].replace('_', '.') : 'Unknown';
    } else if (/android (\d+\.\d+)/i.test(ua)) {
        os = 'Android';
        const match = ua.match(/android (\d+\.\d+)/i);
        osVersion = match ? match[1] : 'Unknown';
    } else if (/mac os x (\d+[._]\d+)/i.test(ua)) {
        os = 'macOS';
        const match = ua.match(/mac os x (\d+[._]\d+)/i);
        osVersion = match ? match[1].replace('_', '.') : 'Unknown';
    } else if (/linux/i.test(ua)) {
        os = 'Linux';
    } else if (/cros/i.test(ua)) {
        os = 'Chrome OS';
    }

    return {
        device,
        browser,
        browserVersion,
        os,
        osVersion,
        isBot,
        isMobile,
        isTablet,
        isDesktop,
        rawUserAgent: userAgent,
    };
};

/**
 * Check if two user agents are similar (same device/browser/os)
 * @param {string} ua1 - First user agent
 * @param {string} ua2 - Second user agent
 * @returns {boolean} - True if similar
 */
export const isSimilarUserAgent = (ua1, ua2) => {
    const parsed1 = parseUserAgent(ua1);
    const parsed2 = parseUserAgent(ua2);

    return (
        parsed1.device === parsed2.device &&
        parsed1.browser === parsed2.browser &&
        parsed1.os === parsed2.os
    );
};

/**
 * Get user-friendly device description
 * @param {string} userAgent - User agent string
 * @returns {string} - Friendly description
 */
export const getDeviceDescription = (userAgent) => {
    const parsed = parseUserAgent(userAgent);

    if (parsed.isBot) {
        return `${parsed.browser} (Bot)`;
    }

    return `${parsed.browser} on ${parsed.device} (${parsed.os})`;
};