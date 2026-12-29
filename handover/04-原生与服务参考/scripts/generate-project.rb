#!/usr/bin/env ruby
require 'xcodeproj'
require 'fileutils'
root = File.expand_path('..', __dir__)
path = File.join(root, 'ios', 'Tuned.xcodeproj')
project = Xcodeproj::Project.new(path)
project.root_object.attributes['LastUpgradeCheck'] = '1600'
target = project.new_target(:application, 'Tuned', :ios, '17.0')
group = project.main_group.new_group('Tuned', 'Tuned')
Dir[File.join(root, 'ios/Tuned/**/*.swift')].sort.each do |file|
  relative = file.sub(File.join(root,'ios/Tuned/'), '')
  target.source_build_phase.add_file_reference(group.new_file(relative))
end
target.resources_build_phase.add_file_reference(group.new_file('Assets.xcassets'))
%w[DSEG7Classic-Bold.ttf PrivacyInfo.xcprivacy].each do |name|
 target.resources_build_phase.add_file_reference(group.new_file("Resources/#{name}"))
end
%w[Debug Release].each { |name| group.new_file("Info-#{name}.plist") }
target.build_configurations.each do |config|
 config.build_settings.merge!({
  'PRODUCT_BUNDLE_IDENTIFIER'=>'app.tuned.voice',
  'PRODUCT_NAME'=>'Tuned',
  'SWIFT_VERSION'=>'5.0',
  'IPHONEOS_DEPLOYMENT_TARGET'=>'17.0',
  'TARGETED_DEVICE_FAMILY'=>'1',
  'CODE_SIGN_STYLE'=>'Automatic',
  'DEVELOPMENT_TEAM'=>'',
  'GENERATE_INFOPLIST_FILE'=>'NO',
  'INFOPLIST_FILE'=>"Tuned/Info-#{config.name}.plist",
  'MARKETING_VERSION'=>'0.1.0',
  'CURRENT_PROJECT_VERSION'=>'1',
  'ENABLE_USER_SCRIPT_SANDBOXING'=>'YES',
  'SUPPORTS_MACCATALYST'=>'NO',
  'SWIFT_EMIT_LOC_STRINGS'=>'YES'
 })
 if config.name=='Debug'
  config.build_settings['SWIFT_ACTIVE_COMPILATION_CONDITIONS']='DEBUG'
  config.build_settings['SWIFT_OPTIMIZATION_LEVEL']='-Onone'
 else
  config.build_settings['SWIFT_OPTIMIZATION_LEVEL']='-O'
 end
end
project.files.each do |ref|
 if ref.path&.end_with?('Foundation.framework')
  ref.source_tree = 'SDKROOT'
  ref.path = 'System/Library/Frameworks/Foundation.framework'
 end
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(path, 'Tuned', true)
puts "Generated #{path}"
