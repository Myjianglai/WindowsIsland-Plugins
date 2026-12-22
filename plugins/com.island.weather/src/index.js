function condition(code) {
  if (code === 0) return "晴";
  if (code === 1) return "晴间多云";
  if (code === 2) return "多云";
  if (code === 3) return "阴";
  if ([45, 48].includes(code)) return "雾";
  if ([56, 57, 66, 67].includes(code)) return "冻雨";
  if (code >= 51 && code <= 55) return "毛毛雨";
  if (code >= 61 && code <= 65) return "雨";
  if (code >= 71 && code <= 77) return "雪";
  if (code >= 80 && code <= 82) return "阵雨";
  if ([85, 86].includes(code)) return "阵雪";
  if (code >= 95 && code <= 99) return "雷暴";
  return "天气未知";
}

function render({ choice, data: { current, daily }, options }) {
  const prefs = options || {};
  const fahrenheit = prefs["温度单位"] === "°F";
  const unit = fahrenheit ? "F" : "C";
  function degrees(value) {
    if (!Number.isFinite(value)) throw new Error("缺少气温");
    return Math.round(fahrenheit ? value * 1.8 + 32 : value) + "°";
  }
  const sky = condition(current.weather_code);
  const temp = degrees(current.temperature_2m) + unit;
  const lines = [];
  const metrics = [];
  if (prefs["体感温度"] !== "关闭") metrics.push("体感 " + degrees(current.apparent_temperature) + unit);
  if (prefs["湿度"] !== "关闭" && Number.isFinite(current.relative_humidity_2m))
    metrics.push("湿度 " + current.relative_humidity_2m + "%");
  if (prefs["风速"] !== "关闭" && Number.isFinite(current.wind_speed_10m)) {
    const windUnit = prefs["风速单位"] || "km/h";
    const speed = current.wind_speed_10m * (windUnit === "m/s" ? 1 / 3.6 : windUnit === "mph" ? 0.621371 : 1);
    metrics.push("风速 " + speed.toFixed(1) + " " + windUnit);
  }
  if (metrics.length) lines.push(metrics.join("    "));
  ["今天", "明天", "后天"].forEach((day, i) => {
    const chance = daily.precipitation_probability_max?.[i];
    const rain = prefs["降水概率"] !== "关闭" && Number.isFinite(chance) ? "    降水 " + chance + "%" : "";
    lines.push(`${day}    ${daily.time[i].slice(5)}    ${condition(daily.weather_code[i])}    ${degrees(daily.temperature_2m_min[i])} – ${degrees(daily.temperature_2m_max[i])}${rain}`);
  });
  lines.push("天气数据来自 Open-Meteo · CC BY 4.0");
  return { compact: `${sky} ${temp}`, title: `${choice}  ·  三日天气`, metric: `${temp}   ${sky}`, lines };
}
