#include <unity.h>
#include "homeit_logic.h"

void setUp(void) {}
void tearDown(void) {}

void test_scale_adc_to_voltage(void) {
  TEST_ASSERT_FLOAT_WITHIN(0.1f, 0.0f, homeit::scaleAdcToVoltage(0));
  TEST_ASSERT_FLOAT_WITHIN(0.5f, 250.0f, homeit::scaleAdcToVoltage(4095));
  TEST_ASSERT_FLOAT_WITHIN(0.5f, 125.0f, homeit::scaleAdcToVoltage(2048));
}

void test_compute_power_and_energy(void) {
  TEST_ASSERT_FLOAT_WITHIN(0.1f, 220.0f, homeit::computePowerW(220.0f, 1.0f, true, false));
  TEST_ASSERT_FLOAT_WITHIN(0.01f, 0.0f, homeit::computePowerW(220.0f, 1.0f, false, false));
  TEST_ASSERT_FLOAT_WITHIN(0.01f, 0.0f, homeit::computePowerW(220.0f, 1.0f, true, true));

  // 1000 W durante 3600 s (3_600_000 ms) = 1.0 kWh
  double kwh = homeit::computeEnergyDeltaKwh(1000.0f, 3600000);
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 1.0f, static_cast<float>(kwh));
}

void test_network_quality_evaluation(void) {
  TEST_ASSERT_EQUAL(homeit::NetworkQuality::Disconnected,
                    homeit::evaluateNetworkQuality(false, 10.0f, 0.0f, 120.0f, 5.0f));
  TEST_ASSERT_EQUAL(homeit::NetworkQuality::Good,
                    homeit::evaluateNetworkQuality(true, 25.0f, 0.2f, 120.0f, 5.0f));
  TEST_ASSERT_EQUAL(homeit::NetworkQuality::Fair,
                    homeit::evaluateNetworkQuality(true, 135.0f, 0.5f, 120.0f, 5.0f));
  TEST_ASSERT_EQUAL(homeit::NetworkQuality::Poor,
                    homeit::evaluateNetworkQuality(true, 250.0f, 6.0f, 120.0f, 5.0f));
}

void test_environment_abnormal(void) {
  TEST_ASSERT_FALSE(homeit::isEnvironmentAbnormal(23.0f, 50.0f, 15.0f, 30.0f, 30.0f, 75.0f));
  TEST_ASSERT_TRUE(homeit::isEnvironmentAbnormal(35.0f, 50.0f, 15.0f, 30.0f, 30.0f, 75.0f));
  TEST_ASSERT_TRUE(homeit::isEnvironmentAbnormal(23.0f, 82.0f, 15.0f, 30.0f, 30.0f, 75.0f));
}

void test_command_validation_and_idempotency(void) {
  homeit::CommandInput valid{"cmd_1", "tv", "off", 1000, 5000};
  auto res1 = homeit::evaluateCommand(valid, 2000, "");
  TEST_ASSERT_TRUE(res1.shouldExecute);
  TEST_ASSERT_EQUAL(homeit::CommandResultStatus::Executed, res1.status);

  // Idempotencia: mismo commandId
  auto resDup = homeit::evaluateCommand(valid, 2100, "cmd_1");
  TEST_ASSERT_FALSE(resDup.shouldExecute);
  TEST_ASSERT_EQUAL(homeit::CommandResultStatus::Rejected, resDup.status);

  // Expirado
  auto resExp = homeit::evaluateCommand(valid, 6000, "");
  TEST_ASSERT_FALSE(resExp.shouldExecute);
  TEST_ASSERT_EQUAL(homeit::CommandResultStatus::Expired, resExp.status);

  // Equipo inválido
  homeit::CommandInput badEq{"cmd_2", "microwave", "on", 1000, 5000};
  auto resBad = homeit::evaluateCommand(badEq, 2000, "");
  TEST_ASSERT_FALSE(resBad.shouldExecute);
  TEST_ASSERT_EQUAL(homeit::CommandResultStatus::Rejected, resBad.status);
}

void test_backoff_capped(void) {
  TEST_ASSERT_EQUAL_UINT32(1000, homeit::computeBackoffMs(0));
  TEST_ASSERT_EQUAL_UINT32(4000, homeit::computeBackoffMs(2));
  TEST_ASSERT_EQUAL_UINT32(30000, homeit::computeBackoffMs(8));
}

int main(int argc, char** argv) {
  UNITY_BEGIN();
  RUN_TEST(test_scale_adc_to_voltage);
  RUN_TEST(test_compute_power_and_energy);
  RUN_TEST(test_network_quality_evaluation);
  RUN_TEST(test_environment_abnormal);
  RUN_TEST(test_command_validation_and_idempotency);
  RUN_TEST(test_backoff_capped);
  return UNITY_END();
}
